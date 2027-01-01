import { projectUrl, publishableKey, supabase } from './supabase';

// Kompyuterdan yuklangan dars videolari. Supabase'ning bepul tarifida bitta fayl 50 MB dan oshmaydi,
// shuning uchun kattaroq video yuklashdan oldin shu brauzerning o'zida siqiladi.

export const BUCKET = 'dars-videolari';
export const MAX_FILE = 50 * 1024 * 1024;
export const STORAGE_LIMIT = 1024 * 1024 * 1024; // bepul tarifdagi jami joy
const TARGET = 46 * 1024 * 1024;
const AUDIO_BITRATE = 64_000;
const MIN_VIDEO_BITRATE = 180_000; // bundan pastida ekrandagi yozuv o'qilmay qoladi
const PLAYABLE = ['avc', 'vp8', 'vp9', 'av1'];

export type VideoProblem = 'unreadable' | 'too_long' | 'unsupported' | 'upload_failed' | 'cancelled';
export class VideoError extends Error {
  constructor(public problem: VideoProblem) { super(problem); }
}

/** Yuklashga tayyor faylni qaytaradi: kichik va hamma brauzer ochadigan video o'zicha qoladi, qolgani siqiladi */
export async function prepareVideo(file: File, onProgress: (part: number) => void, signal: AbortSignal, target = TARGET): Promise<Blob> {
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec } = await import('mediabunny');
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = await input.getPrimaryVideoTrack().catch(() => null);
  if (!track) throw new VideoError('unreadable');
  const [codec, duration, width, height] = await Promise.all([track.getCodec(), input.computeDuration(), track.getDisplayWidth(), track.getDisplayHeight()]);

  if (file.size <= MAX_FILE && ['video/mp4', 'video/webm'].includes(file.type) && codec && PLAYABLE.includes(codec)) return file;

  const bitrate = Math.min(3_000_000, Math.floor((target * 8 * 0.94) / Math.max(1, duration)) - AUDIO_BITRATE);
  if (bitrate < MIN_VIDEO_BITRATE) throw new VideoError('too_long');
  // Qisqa videoda joy yetadi: 1080 da qoladi, kod va jadvaldagi mayda yozuv tiniq chiqadi. Uzunroqlari 720.
  const scale = Math.min(1, (bitrate < 260_000 ? 540 : bitrate < 2_000_000 ? 720 : 1080) / Math.min(width, height));
  const size = { width: Math.round((width * scale) / 2) * 2, height: Math.round((height * scale) / 2) * 2 };
  const quality = new Quality({ bitrate });
  // H.264 va AAC hamma telefonda ochiladi; kompyuterda ular bo'lmasa, VP9 va Opus
  const videoCodec = await getFirstEncodableVideoCodec(['avc', 'vp9'], { ...size, quality });
  const audioQuality = new Quality({ bitrate: AUDIO_BITRATE });
  const audioCodec = await getFirstEncodableAudioCodec(['aac', 'opus'], { quality: audioQuality });
  if (!videoCodec) throw new VideoError('unsupported');

  const memory = new BufferTarget();
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: memory }),
    tracks: 'primary',
    video: { ...size, fit: 'contain', frameRate: 30, codec: videoCodec, quality, forceTranscode: true },
    audio: audioCodec ? { codec: audioCodec, quality: audioQuality, forceTranscode: true } : undefined,
  });
  // Ovozi bor videodan ovoz tushib qolsa, buni jimgina o'tkazib yubormaymiz
  if (!conversion.isValid || conversion.discardedTracks.some((t) => t.track.type === 'audio' && t.reason !== 'discarded_by_user' && t.reason !== 'max_track_count_reached')) throw new VideoError('unsupported');
  conversion.onProgress = onProgress;
  const cancel = () => void conversion.cancel();
  signal.addEventListener('abort', cancel);
  try {
    if (signal.aborted) throw new VideoError('cancelled');
    await conversion.execute();
  } catch (error) {
    throw signal.aborted ? new VideoError('cancelled') : error instanceof VideoError ? error : new VideoError('unsupported');
  } finally {
    signal.removeEventListener('abort', cancel);
  }
  if (signal.aborted) throw new VideoError('cancelled');
  const bytes = memory.buffer?.byteLength;
  if (!bytes) throw new VideoError('unsupported');
  if (bytes > MAX_FILE) {
    // Kodek belgilangan hajmdan oshirib yubordi: bir marta pastroq sifatda qayta uriniladi
    if (target < TARGET) throw new VideoError('too_long');
    return prepareVideo(file, onProgress, signal, Math.min(TARGET * 0.8, (TARGET * TARGET) / bytes));
  }
  return new Blob([memory.buffer as ArrayBuffer], { type: 'video/mp4' });
}

/** Faylni bo'laklab yuklaydi: internet uzilib qolsa, to'xtagan joyidan davom etadi. Ombordagi nomini qaytaradi. */
export async function uploadVideo(video: Blob, onProgress: (part: number) => void, signal: AbortSignal): Promise<string> {
  const { Upload } = await import('tus-js-client');
  const path = `${crypto.randomUUID()}.${video.type === 'video/webm' ? 'webm' : 'mp4'}`;
  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new VideoError('cancelled'));
    const upload = new Upload(video, {
      endpoint: `${projectUrl}/storage/v1/upload/resumable`,
      retryDelays: [0, 2000, 5000, 10000, 20000],
      chunkSize: 6 * 1024 * 1024, // Supabase aynan shu o'lchamni talab qiladi
      uploadDataDuringCreation: true,
      storeFingerprintForResuming: false,
      metadata: { bucketName: BUCKET, objectName: path, contentType: video.type, cacheControl: '3600' },
      headers: { apikey: publishableKey },
      // Uzoq yuklashda kirish kaliti yangilanadi, shuning uchun har bo'lakda qaytadan olinadi
      onBeforeRequest: async (request) => {
        const { data } = await supabase.auth.getSession();
        request.setHeader('Authorization', `Bearer ${data.session?.access_token ?? publishableKey}`);
      },
      onProgress: (sent, total) => onProgress(sent / total),
      onError: () => reject(new VideoError('upload_failed')),
      onSuccess: () => resolve(),
    });
    signal.addEventListener('abort', () => {
      void upload.abort(true).catch(() => undefined);
      reject(new VideoError('cancelled'));
    }, { once: true });
    upload.start();
  });
  return path;
}

export const removeVideo = async (path: string) => { await supabase.storage.from(BUCKET).remove([path]); };

/** Faqat ruxsati bor odamga 6 soatlik havola beradi */
export const videoUrl = async (path: string) => (await supabase.storage.from(BUCKET).createSignedUrl(path, 6 * 3600)).data?.signedUrl ?? null;

export const megabytes = (bytes: number) => `${bytes < 10 * 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1).replace('.', ',') : Math.round(bytes / 1024 / 1024)} MB`;
