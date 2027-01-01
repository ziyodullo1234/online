import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import { Lock, Pause, Phone, Play } from 'lucide-react';
import { formatPrice } from '../components/courseMeta';
import { CourseRosette } from '../components/CourseRosette';
import { Header } from '../components/Header';
import { useDraft } from '../lib/draft';
import { Access, useCatalog } from '../context/CatalogContext';
import '../styles/premium.css';

export const PHONE = '+998 95 057 10 17';

// Logotiplar: Simple Icons (CC0)
const LOGOS = {
  react: 'M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z',
  django: 'M11.146 0h3.924v18.166c-2.013.382-3.491.535-5.096.535-4.791 0-7.288-2.166-7.288-6.32 0-4.002 2.65-6.6 6.753-6.6.637 0 1.121.05 1.707.203zm0 9.143a3.894 3.894 0 00-1.325-.204c-1.988 0-3.134 1.223-3.134 3.365 0 2.09 1.096 3.236 3.109 3.236.433 0 .79-.025 1.35-.102V9.142zM21.314 6.06v9.098c0 3.134-.229 4.638-.917 5.937-.637 1.249-1.478 2.039-3.211 2.905l-3.644-1.733c1.733-.815 2.574-1.53 3.109-2.625.561-1.121.739-2.421.739-5.835V6.059h3.924zM17.39.021h3.924v4.026H17.39z',
  flutter: 'M14.314 0L2.3 12 6 15.7 21.684.013h-7.357zm.014 11.072L7.857 17.53l6.47 6.47H21.7l-6.46-6.468 6.46-6.46h-7.37z',
  python: 'M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z',
  javascript: 'M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z',
  typescript: 'M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75c.612 0 1.154.037 1.627.111a6.38 6.38 0 0 1 1.306.34v2.458a3.95 3.95 0 0 0-.643-.361 5.093 5.093 0 0 0-.717-.26 5.453 5.453 0 0 0-1.426-.2c-.3 0-.573.028-.819.086a2.1 2.1 0 0 0-.623.242c-.17.104-.3.229-.393.374a.888.888 0 0 0-.14.49c0 .196.053.373.156.529.104.156.252.304.443.444s.423.276.696.41c.273.135.582.274.926.416.47.197.892.407 1.266.628.374.222.695.473.963.753.268.279.472.598.614.957.142.359.214.776.214 1.253 0 .657-.125 1.21-.373 1.656a3.033 3.033 0 0 1-1.012 1.085 4.38 4.38 0 0 1-1.487.596c-.566.12-1.163.18-1.79.18a9.916 9.916 0 0 1-1.84-.164 5.544 5.544 0 0 1-1.512-.493v-2.63a5.033 5.033 0 0 0 3.237 1.2c.333 0 .624-.03.872-.09.249-.06.456-.144.623-.25.166-.108.29-.234.373-.38a1.023 1.023 0 0 0-.074-1.089 2.12 2.12 0 0 0-.537-.5 5.597 5.597 0 0 0-.807-.444 27.72 27.72 0 0 0-1.007-.436c-.918-.383-1.602-.852-2.053-1.405-.45-.553-.676-1.222-.676-2.005 0-.614.123-1.141.369-1.582.246-.441.58-.804 1.004-1.089a4.494 4.494 0 0 1 1.47-.629 7.536 7.536 0 0 1 1.77-.201zm-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z',
  nodejs: 'M11.998,24c-0.321,0-0.641-0.084-0.922-0.247l-2.936-1.737c-0.438-0.245-0.224-0.332-0.08-0.383 c0.585-0.203,0.703-0.25,1.328-0.604c0.065-0.037,0.151-0.023,0.218,0.017l2.256,1.339c0.082,0.045,0.197,0.045,0.272,0l8.795-5.076 c0.082-0.047,0.134-0.141,0.134-0.238V6.921c0-0.099-0.053-0.192-0.137-0.242l-8.791-5.072c-0.081-0.047-0.189-0.047-0.271,0 L3.075,6.68C2.99,6.729,2.936,6.825,2.936,6.921v10.15c0,0.097,0.054,0.189,0.139,0.235l2.409,1.392 c1.307,0.654,2.108-0.116,2.108-0.89V7.787c0-0.142,0.114-0.253,0.256-0.253h1.115c0.139,0,0.255,0.112,0.255,0.253v10.021 c0,1.745-0.95,2.745-2.604,2.745c-0.508,0-0.909,0-2.026-0.551L2.28,18.675c-0.57-0.329-0.922-0.945-0.922-1.604V6.921 c0-0.659,0.353-1.275,0.922-1.603l8.795-5.082c0.557-0.315,1.296-0.315,1.848,0l8.794,5.082c0.57,0.329,0.924,0.944,0.924,1.603 v10.15c0,0.659-0.354,1.273-0.924,1.604l-8.794,5.078C12.643,23.916,12.324,24,11.998,24z M19.099,13.993 c0-1.9-1.284-2.406-3.987-2.763c-2.731-0.361-3.009-0.548-3.009-1.187c0-0.528,0.235-1.233,2.258-1.233 c1.807,0,2.473,0.389,2.747,1.607c0.024,0.115,0.129,0.199,0.247,0.199h1.141c0.071,0,0.138-0.031,0.186-0.081 c0.048-0.054,0.074-0.123,0.067-0.196c-0.177-2.098-1.571-3.076-4.388-3.076c-2.508,0-4.004,1.058-4.004,2.833 c0,1.925,1.488,2.457,3.895,2.695c2.88,0.282,3.103,0.703,3.103,1.269c0,0.983-0.789,1.402-2.642,1.402 c-2.327,0-2.839-0.584-3.011-1.742c-0.02-0.124-0.126-0.215-0.253-0.215h-1.137c-0.141,0-0.254,0.112-0.254,0.253 c0,1.482,0.806,3.248,4.655,3.248C17.501,17.007,19.099,15.91,19.099,13.993z',
  html: 'M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z',
  postgresql: 'M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z',
  figma: 'M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z',
  excel: 'M23 1.5q.41 0 .7.3.3.29.3.7v19q0 .41-.3.7-.29.3-.7.3H7q-.41 0-.7-.3-.3-.29-.3-.7V18H1q-.41 0-.7-.3-.3-.29-.3-.7V7q0-.41.3-.7Q.58 6 1 6h5V2.5q0-.41.3-.7.29-.3.7-.3zM6 13.28l1.42 2.66h2.14l-2.38-3.87 2.34-3.8H7.46l-1.3 2.4-.05.08-.04.09-.64-1.28-.66-1.29H2.59l2.27 3.82-2.48 3.85h2.16zM14.25 21v-3H7.5v3zm0-4.5v-3.75H12v3.75zm0-5.25V7.5H12v3.75zm0-5.25V3H7.5v3zm8.25 15v-3h-6.75v3zm0-4.5v-3.75h-6.75v3.75zm0-5.25V7.5h-6.75v3.75zm0-5.25V3h-6.75v3Z',
};

export interface Direction {
  /** Sahifalar manzili: /course/react, /payment/react. Bazadagi courses.id bilan bir xil. */
  id: string;
  name: string;
  about: string;
  /** Kurslar sahifasidagi katta sahnada chiqadigan tushuntirish */
  detail: string;
  logo?: keyof typeof LOGOS;
  /** Logotipi yo'q kurslar uchun belgi */
  glyph?: string;
  /** Eshik ichining rangi, undagi logotip rangi va yopiq eshikdagi logotip rangi */
  room: string;
  ink: string;
  front: string;
}

// Kursning ko'rinishi shu yerda, narxi va darslari esa admin panelda (/admin).
// Yangi kurs qo'shish uchun shu ro'yxatga bitta qator qo'shing va bazadagi courses jadvaliga ham shu id ni yozing.
export const DIRECTIONS: Direction[] = [
  { id: 'react', name: 'React', about: 'Zamonaviy saytlar', detail: "Tugma, forma va ro'yxatlarni alohida bo'laklar qilib yig'ib, tez ishlaydigan sayt quriladi.", logo: 'react', room: '#61DAFB', ink: '#0B1B3A', front: '#61DAFB' },
  { id: 'django', name: 'Django', about: 'Python bilan backend', detail: "Python'da yozilgan tayyor asos: foydalanuvchilar, ma'lumotlar bazasi va admin panel bitta joyda.", logo: 'django', room: '#0C4B33', ink: '#FFFFFF', front: '#5FD6A2' },
  { id: 'flutter', name: 'Flutter', about: 'Mobil ilovalar', detail: "Bitta kod yoziladi, ilova esa Android'da ham, iPhone'da ham ishlaydi.", logo: 'flutter', room: '#0468D7', ink: '#FFFFFF', front: '#54C5F8' },
  { id: 'python', name: 'Python', about: 'Dasturlash asoslari', detail: "O'qilishi oson til. Dasturlashni birinchi marta o'rganayotganlar ko'pincha shundan boshlaydi.", logo: 'python', room: '#FFD43B', ink: '#1E4C78', front: '#FFD43B' },
  { id: 'javascript', name: 'JavaScript', about: 'Jonli sahifalar', detail: "Brauzer tushunadigan til. Saytdagi menyu, o'yin va animatsiyalar shu bilan harakatlanadi.", logo: 'javascript', room: '#F7DF1E', ink: '#14140A', front: '#F7DF1E' },
  { id: 'typescript', name: 'TypeScript', about: 'Ishonchli kod', detail: "JavaScript'ning xatoni oldindan ko'rsatadigan shakli. Katta loyihalarda asqotadi.", logo: 'typescript', room: '#3178C6', ink: '#FFFFFF', front: '#6CB2FF' },
  { id: 'nodejs', name: 'Node.js', about: 'Server dasturlash', detail: "JavaScript'ni serverda ishlatadi: so'rovlarni qabul qiladi va ma'lumotni saytga yetkazadi.", logo: 'nodejs', room: '#347A33', ink: '#FFFFFF', front: '#7FD16B' },
  { id: 'html-css', name: 'HTML va CSS', about: 'Birinchi saytingiz', detail: "Har qanday saytning suyagi va ko'rinishi. Sayt yasash shu ikkisidan boshlanadi.", logo: 'html', room: '#C73E1A', ink: '#FFFFFF', front: '#FF7A50' },
  { id: 'postgresql', name: 'PostgreSQL', about: "Ma'lumotlar bazasi", detail: "Foydalanuvchi, buyurtma va to'lovlar tartib bilan saqlanadigan ma'lumotlar bazasi.", logo: 'postgresql', room: '#336791', ink: '#FFFFFF', front: '#8CBDEB' },
  { id: 'figma', name: 'Figma', about: 'Sayt va ilova dizayni', detail: "Sayt yoki ilova kod yozilishidan oldin shu yerda chiziladi va sinab ko'riladi.", logo: 'figma', room: '#8638E5', ink: '#FFFFFF', front: '#C79BFF' },
  { id: 'excel', name: 'Excel', about: 'Jadval va hisobotlar', detail: "Hisob-kitob, jadval va hisobotlarni qo'lda emas, formulalar bilan bajarish.", logo: 'excel', room: '#107C41', ink: '#FFFFFF', front: '#4FD08A' },
  { id: 'ingliz-tili', name: 'Ingliz tili', about: 'Noldan boshlab', detail: "Gapirish, tushunish va yozish. Dasturlash hujjatlarini ham asl tilida o'qiysiz.", glyph: 'Aa', room: '#F4B942', ink: '#101B3F', front: '#F4B942' },
];


const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const starPoints = (r: number, c: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    return [c + radius * Math.cos((i * Math.PI) / 8), c + radius * Math.sin((i * Math.PI) / 8)].map((n) => n.toFixed(2));
  });
const STAR = `polygon(${starPoints(50, 50).map(([x, y]) => `${x}% ${y}%`).join(',')})`;
export const tiles = (fill: string, hole: string) => {
  const star = (r: number, color: string) => `<polygon points='${starPoints(r, 48).map((p) => p.join(',')).join(' ')}' fill='${color}'/>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>${star(46, fill)}${star(18, hole)}</svg>`)}")`;
};
const LEAF = tiles('#2443A8', '#1A2A6B');
const BAND = tiles('#F7C75F', '#F4B942');
const SPANDREL = tiles('#3158CC', '#17A3A0');
/** Peshtoq tepasidagi bezak: uch rangli yulduzlar qatori */
const FRIEZE = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='168' height='56'>${['#17A3A0', '#F4B942', '#3158CC'].map((fill, i) => `<g transform='translate(${i * 56 + 28} 28)'><polygon points='${starPoints(27, 0).map((q) => q.join(',')).join(' ')}' fill='${fill}'/><polygon points='${starPoints(11, 0).map((q) => q.join(',')).join(' ')}' fill='#101B4D'/></g>`).join('')}</svg>`)}")`;

const soonStyles = `
.s-tiles { position: absolute; inset: 0; background-size: 96px 96px; background-position: center top; }
.s-door { touch-action: manipulation; }
.s-door:focus-visible { outline: 3px solid #F4B942 !important; outline-offset: 6px; }
.s-glow { position: absolute; inset: -16% -26% 8%; background: radial-gradient(closest-side, var(--room), transparent); opacity: 0; transform: scale(.7); transition: opacity .7s ease, transform 1.1s ${EASE}; }
.s-arch { clip-path: url(#s-arch-shape); }
.s-frame { background: #3158CC; transition: background-color .5s ease; }
.s-room { perspective: 700px; background: var(--room); }
.s-leaf { position: absolute; top: 0; bottom: 0; width: 50.3%; background-color: #1A2A6B; background-size: 60px 60px; transition: transform 1.1s ${EASE}; backface-visibility: hidden; }
.s-leaf.is-left { left: 0; transform-origin: left; box-shadow: inset -2px 0 0 #101B4D; background-position: right center; }
.s-leaf.is-right { right: 0; transform-origin: right; box-shadow: inset 2px 0 0 #101B4D; background-position: left center; }
.s-star { clip-path: ${STAR}; }
.s-seal { transition: transform .8s ${EASE}, opacity .35s ease; }
.s-inside { transform: scale(.45) rotate(-35deg); opacity: 0; transition: transform 1s ${EASE} .08s, opacity .4s ease .08s; }
.s-ray { background: var(--ink); opacity: .13; }

.s-door.is-open .s-glow { opacity: .55; transform: none; }
.s-door.is-open .s-frame { background: #F4F7FB; }
.s-door.is-light.is-open .s-frame { background: #14235C; }
.s-door.is-open .s-leaf.is-left { transform: rotateY(-82deg); }
.s-door.is-open .s-leaf.is-right { transform: rotateY(82deg); }
.s-door.is-open .s-seal { transform: scale(1.7) rotate(120deg); opacity: 0; }
.s-door.is-open .s-inside { transform: none; opacity: 1; }
.s-join { transition: background-color .3s ease, transform .5s ${EASE}; }
.s-door:hover .s-join { background: #fff; transform: translateY(-3px); }
.s-door.is-light:hover .s-join { background: #14235C; color: #fff; }
.s-call { transition: background-color .3s ease, transform .4s ${EASE}; }
.s-call:hover { background-color: #2443A8; transform: scale(1.03); }

@media (prefers-reduced-motion: no-preference) {
  .s-door { animation: s-door 1.1s ${EASE} backwards; }
  .s-door.is-open .s-ray { animation: s-spin 18s linear infinite; }
  .s-door.is-open .s-logo { animation: s-beat 1.8s ease-in-out .7s infinite; }
  .s-door.is-open .s-logo.is-react { animation: s-spin 7s linear infinite; }
  .s-dot { animation: s-dot 1.5s ease-in-out infinite; }
  .s-ring { animation: s-ring 3s ease-in-out infinite; }
  .s-pulse { animation: s-pulse 3s ease-out infinite; }
}
@media (prefers-reduced-motion: reduce) {
  .s-leaf, .s-seal, .s-inside, .s-glow, .s-call, .s-join { transition: none; }
}
@keyframes s-door { from { opacity: 0; transform: translateY(80px) scale(.92); } }
@keyframes s-spin { to { transform: rotate(360deg); } }
@keyframes s-beat { 50% { transform: scale(1.1); } }
@keyframes s-dot { 0%, 60%, 100% { transform: none; } 30% { transform: translateY(-4px); } }
@keyframes s-ring { 0%, 40%, 100% { transform: none; } 5%, 15%, 25% { transform: rotate(-16deg); } 10%, 20%, 30% { transform: rotate(16deg); } }
@keyframes s-pulse { 0% { transform: scale(.8); opacity: .5; } 60%, 100% { transform: scale(1.7); opacity: 0; } }
`;

export function Logo({ direction, className }: { direction: Direction; className: string }) {
  return direction.logo
    ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}><path d={LOGOS[direction.logo]} /></svg>
    : <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}><text x="12" y="18" textAnchor="middle" fontSize="18" fontWeight="800" letterSpacing="-1">{direction.glyph}</text></svg>;
}

function Arch({ direction, className }: { direction: Direction; className: string }) {
  const { ink, front, logo } = direction;
  return (
    <span aria-hidden="true" className={`s-arch s-frame relative block px-2 pt-2.5 ${className}`}>
      <span className="s-arch s-room relative block h-full overflow-hidden">
        <span className="absolute inset-0 flex items-center justify-center pt-7" style={{ color: ink }}>
          <span className="s-inside relative flex h-32 w-32 items-center justify-center">
            <span className="s-star s-ray absolute inset-0" />
            <Logo direction={direction} className={`s-logo relative h-[72px] w-[72px] ${logo === 'react' ? 'is-react' : ''}`} />
          </span>
        </span>
        <span className="s-leaf is-left" style={{ backgroundImage: LEAF }} />
        <span className="s-leaf is-right" style={{ backgroundImage: LEAF }} />
        <span className="absolute inset-0 flex items-center justify-center pt-7">
          <span className="s-seal relative flex h-24 w-24 items-center justify-center" style={{ color: front }}>
            <span className="s-star absolute inset-0 bg-[#0C1540]" />
            <Logo direction={direction} className="relative h-10 w-10" />
          </span>
        </span>
      </span>
    </span>
  );
}

const ArchShape = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <clipPath id="s-arch-shape" clipPathUnits="objectBoundingBox">
      <path d="M0 1V.36C0 .2 .27 .13 .5 0C.73 .13 1 .2 1 .36V1Z" />
    </clipPath>
  </svg>
);

/** Bitta kursning katta eshigi. To'lov sahifasi ishlatadi. */
export function CourseGate({ direction, open }: { direction: Direction; open: boolean }) {
  return (
    <>
      <style>{soonStyles}</style>
      <ArchShape />
      <div className={`s-door relative ${open ? 'is-open' : ''}`} style={{ '--room': direction.room, '--ink': direction.ink } as CSSProperties}>
        <span aria-hidden="true" className="s-glow" />
        <Arch direction={direction} className="h-[190px] sm:h-[250px] lg:h-[300px]" />
      </div>
    </>
  );
}

/* ---------- Yopiq kurslar: to'lov va tasdiqdan keyin ochiladi ---------- */

const ACCESS: Record<Access, { label: string; action: string }> = {
  locked: { label: "To'lovdan keyin ochiladi", action: 'Joyni band qilish' },
  unpaid: { label: "Joyingiz band. To'lov qiling, admin tasdiqlagach ochiladi", action: "To'lov qilish" },
  rejected: { label: 'Arizangiz tasdiqlanmadi', action: 'Qayta yuborish' },
  approved: { label: 'Tasdiqlandi, darslar qo\'shilmoqda', action: "Arizamni ko'rish" },
  open: { label: 'Siz uchun ochiq', action: "Darslarni ko'rish" },
};
const TILE_LABEL: Record<Access, string> = { locked: 'Yopiq', unpaid: "To'lov qiling", rejected: 'Rad etildi', approved: 'Qabul qilindi', open: 'Ochiq' };

/** Kurs kartasi uchun hamma narsa: bosqich, havola, "40 ta video, 450 000 so'm" */
function useCourseInfo() {
  const { access, videos, course, link, isOpen } = useCatalog();
  return (id: string) => {
    const state = access(id);
    const count = videos(id);
    const price = course(id)?.price ?? null;
    // Ro'yxati ochiq kursda avval videolar nomi va bepul darslar ko'rinadi, yozilish o'sha yerda
    const listed = state === 'locked' && isOpen(id);
    return {
      state,
      action: listed ? "Videolar ro'yxati" : ACCESS[state].action,
      tile: state === 'locked' && !listed ? "Kursni ko'rish" : listed ? "Videolar ro'yxati" : ACCESS[state].action,
      // Koshin kurs sahifasini ochadi, katta tugma esa to'g'ri yozilishga olib boradi
      page: state === 'open' || state === 'locked' ? link(id) : `/payment/${id}`,
      to: state === 'open' || listed ? link(id) : `/payment/${id}`,
      count: count ? `${count} ta video` : '',
      price: price === null ? '' : price === 0 ? 'bepul' : formatPrice(price),
    };
  };
}

const ORDER = [
  { title: 'Joyni band qilasiz', text: 'Kursni tanlab, ism va telefoningizni yuborasiz.' },
  { title: "To'lov qilasiz", text: "Joyingiz band bo'lgach, kurs pulini to'laysiz." },
  { title: 'Admin tasdiqlaydi', text: 'Shu zahoti kursdagi videolar sizga ochiladi.' },
];

/* ---------- Katta sahna: tanlangan kurs butun ekranni egallaydi ---------- */

const showStyles = `
.c-stage { min-height: max(620px, 100vh); min-height: max(620px, 100svh); touch-action: pan-y; }
.c-doors { position: absolute; inset: 0; perspective: 1800px; overflow: hidden; pointer-events: none; }
.c-leaf { position: absolute; top: 0; bottom: 0; width: 50.1%; background-color: #1A2A6B; background-size: 96px 96px; backface-visibility: hidden; transition: transform .95s ${EASE}; }
.c-leaf.is-left { left: 0; transform-origin: left; background-position: right center; box-shadow: inset -3px 0 0 #101B4D; transform: rotateY(-90deg); }
.c-leaf.is-right { right: 0; transform-origin: right; background-position: left center; box-shadow: inset 3px 0 0 #101B4D; transform: rotateY(90deg); }
.c-seal { position: absolute; left: 50%; top: 50%; width: 220px; height: 220px; margin: -110px 0 0 -110px; transform: scale(0) rotate(-180deg); transition: transform .6s ${EASE}; }
.c-stage.is-shut .c-leaf { transform: none; transition: transform .5s cubic-bezier(.5, 0, .2, 1); }
.c-stage.is-shut .c-seal { transform: none; }
.c-in { transition: opacity .8s ${EASE}, transform 1.1s ${EASE}; transition-delay: calc(.22s + var(--n, 0) * .07s); }
.c-stage.is-shut .c-in { opacity: 0; transform: translateY(48px); transition: none; }
.c-emblem { transition: transform 1.5s ${EASE} .12s; transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); }
.c-stage.is-shut .c-emblem { transform: scale(.5) rotate(-60deg); transition: none; }
.c-stage.is-tilting .c-emblem { transition: transform .25s ease-out; }
.c-name { font-size: calc(clamp(2.6rem, min(15vw, 13svh), 7.4rem) * var(--fit)); }
@media (min-width: 1024px) { .c-name { font-size: calc(clamp(4rem, min(9.2vw, 17svh), 9.5rem) * var(--fit)); } }
.c-go { background: var(--ink); color: var(--room); transition: transform .5s ${EASE}; }
.c-go:hover { transform: scale(1.04); }
.c-stage .c-go:focus-visible, .c-dial button:focus-visible { outline: 3px solid var(--ink) !important; outline-offset: 3px; }

.c-dial { scrollbar-width: none; }
.c-dial::-webkit-scrollbar { display: none; }
.c-pick > span { background: var(--ink); color: var(--room); opacity: .72; transform: scale(.68); transition: transform .6s ${EASE}, opacity .3s ease; }
.c-pick:hover > span { opacity: 1; transform: scale(.84); }
.c-pick[aria-pressed='true'] > span { opacity: 1; transform: rotate(45deg); }
.c-pick svg { transition: transform .6s ${EASE}; }
.c-pick[aria-pressed='true'] svg { transform: rotate(-45deg); }

/* Madrasa peshtoqi: har kurs bitta hujra, derazasi o'z rangida yonadi. Tanlovga kirmagani o'chib turadi */
.c-front { background: #101B4D; }
.c-frieze { height: 56px; background-image: ${FRIEZE}; background-size: 168px 56px; background-position: center; background-repeat: repeat-x; }
.c-wall { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
@media (min-width: 640px) { .c-wall { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; } }
@media (min-width: 900px) { .c-wall { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (min-width: 1280px) { .c-wall { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
.c-cell { container-type: inline-size; }
.c-tile { --glow: var(--room); --mark: var(--ink); display: flex; flex-direction: column; height: 100%; background: #1A2A6B; color: #fff; }
.c-tile.is-dark { --glow: #14205A; --mark: #8297DC; color: #B9C7EE; }
.c-bay { position: relative; display: block; aspect-ratio: 5 / 6; padding: 7% 8% 0; background: #1A2A6B center top / 20% auto; }
.c-bay::before { content: ''; position: absolute; inset: 0; background: var(--room); opacity: 0; transition: opacity .6s ease; }
.c-frame { position: relative; display: block; height: 100%; padding: 7px 7px 0; background: #F4B942; clip-path: url(#s-arch-shape); transition: background-color .6s ease; }
.c-tile.is-dark .c-frame { background: #3A4FA3; }
.c-niche { position: relative; display: block; height: 100%; overflow: hidden; clip-path: url(#s-arch-shape); background: var(--glow); color: var(--mark); transition: background-color .7s ease, color .7s ease; transition-delay: var(--late, 0ms); }
.c-halo { position: absolute; left: 50%; top: 50%; width: 150%; aspect-ratio: 1; translate: -50% -50%; opacity: .55; }
.c-halo .course-rosette { width: 100%; height: 100%; transition: transform 1.6s ${EASE}; }
.c-mark { position: absolute; left: 50%; top: 50%; width: 62%; aspect-ratio: 1; translate: -50% -50%; display: flex; align-items: center; justify-content: center; }
.c-mark > span { position: absolute; inset: 0; background: var(--mark); transition: transform 1s ${EASE}, background-color .7s ease; transition-delay: 0ms, var(--late, 0ms); }
.c-mark > svg { position: relative; width: 44%; height: 44%; color: var(--glow); transition: color .7s ease; transition-delay: var(--late, 0ms); }
.c-sill { position: absolute; inset: auto 0 0; display: flex; min-height: 2.25rem; align-items: center; justify-content: center; gap: .4rem; background: var(--mark); color: var(--glow); font-size: 1rem; font-weight: 700; line-height: 1.1; white-space: nowrap; transition: background-color .7s ease, color .7s ease; transition-delay: var(--late, 0ms); }
/* Yopiq kursda faqat qulf turadi: tasma o'quvchining o'z kurslarini ajratib ko'rsatadi */
.c-sill.is-plain { background: none; color: var(--mark); }
/* Nom hujraning eniga sig'adigan eng katta o'lchamda turadi */
.c-title { font-size: min(1.9rem, (100cqw - 1.75rem) / (var(--long) * .6)); }
/* Eng kichik telefonlar: uzun narx va holat yozuvi ham sig'adi */
@container (max-width: 156px) {
  .c-sill { font-size: .875rem; letter-spacing: -.01em; }
  .c-sill:not(.is-plain) > svg { display: none; }
  .c-words { padding-inline: .7rem; }
  .c-cost { font-size: .9375rem; letter-spacing: -.01em; }
}
.c-tile:focus-visible { outline: 4px solid #F4B942 !important; outline-offset: 3px; }
@media (hover: hover) {
  .c-tile:hover { --glow: var(--room); --mark: var(--ink); color: #fff; }
  .c-tile:hover .c-bay::before { opacity: .55; }
  .c-tile:hover .c-frame { background: #fff; }
  .c-tile:hover .c-mark > span { transform: rotate(90deg); }
  .c-tile:hover .course-rosette { transform: rotate(50deg) scale(1.1); }
}
.c-goal { transition: background-color .3s ease, color .3s ease; }
::view-transition-group(*) { animation-duration: .6s; animation-timing-function: ${EASE}; }
@media (prefers-reduced-motion: no-preference) {
  /* Yulduzlar eshik ochilib bo'lgach aylanadi, shunda ochilish silliq o'tadi */
  .c-spin { animation: s-spin 60s linear 1.9s infinite; will-change: transform; }
  .c-spin.is-back { animation-duration: 44s; animation-direction: reverse; }
  .c-stage.is-shut .c-spin { animation: none; }
  .c-leaf, .c-seal, .c-emblem { will-change: transform; }
}
@media (prefers-reduced-motion: reduce) {
  .c-doors { display: none; }
  .c-stage *, .c-tile, .c-tile *, .c-bay::before { transition: none !important; }
}
`;

const SHUT_MS = 560;
const STAY_MS = 5200;

function Showcase() {
  const { videos } = useCatalog();
  const infoOf = useCourseInfo();
  const total = DIRECTIONS.reduce((sum, d) => sum + videos(d.id), 0);
  const count = DIRECTIONS.length;
  const stageRef = useRef<HTMLElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const [chosen, keep] = useDraft<number>('kurs', 0); // odam o'zi tanlagani
  const [active, setActive] = useState(chosen % count);
  const [picked, setPicked] = useState(chosen % count); // terishda belgilangani: eshik yopilishini kutmaydi
  const [shut, setShut] = useState(() => !prefersReducedMotion());
  const [playing, setPlaying] = useState(() => !chosen && !prefersReducedMotion());
  const [resting, setResting] = useState(false);
  const [seen, setSeen] = useState(true);
  const timer = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    timer.current = window.setTimeout(() => setShut(false), 450);
    return () => window.clearTimeout(timer.current);
  }, []);

  /** Eshik yopiladi, orqasida kurs almashadi, keyin eshik ochiladi. */
  const show = useCallback((index: number) => {
    const next = (index + count) % count;
    setPicked(next);
    window.clearTimeout(timer.current);
    if (prefersReducedMotion()) {
      setActive(next);
      return;
    }
    setShut(true);
    timer.current = window.setTimeout(() => {
      setActive(next);
      timer.current = window.setTimeout(() => setShut(false), 180);
    }, SHUT_MS);
  }, [count]);

  const choose = (index: number) => {
    setPlaying(false);
    keep((index + count) % count);
    if (index !== picked) show(index);
  };

  useEffect(() => {
    if (!playing || resting || !seen) return;
    const next = window.setTimeout(() => show(picked + 1), STAY_MS);
    return () => window.clearTimeout(next);
  }, [playing, resting, seen, picked, show]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.intersectionRatio > 0.4), { threshold: [0, 0.4, 0.6] });
    observer.observe(stageRef.current!);
    return () => observer.disconnect();
  }, []);

  // Telefonda terish yon tomonga suriladi, tanlangan belgi o'rtada turadi
  useEffect(() => {
    const dial = dialRef.current!;
    const item = dial.children[picked] as HTMLElement;
    dial.scrollTo({ left: item.offsetLeft - (dial.clientWidth - item.offsetWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [picked]);

  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || shut || prefersReducedMotion()) return;
    const el = e.currentTarget;
    el.classList.add('is-tilting');
    el.style.setProperty('--ry', `${((e.clientX / el.clientWidth - 0.5) * 34).toFixed(1)}deg`);
    el.style.setProperty('--rx', `${((0.5 - e.clientY / el.clientHeight) * 26).toFixed(1)}deg`);
  };

  const course = DIRECTIONS[active];
  const info = infoOf(course.id);
  const upcoming = DIRECTIONS[picked];
  const order = (n: number) => ({ '--n': n }) as CSSProperties;

  return (
    <section
      ref={stageRef}
      aria-label="Kurslar"
      className={`c-stage relative -mt-16 flex flex-col overflow-hidden pt-16 ${shut ? 'is-shut' : ''}`}
      style={{ background: course.room, color: course.ink, '--room': course.room, '--ink': course.ink } as CSSProperties}
      onPointerMove={tilt}
      onPointerLeave={(e) => {
        e.currentTarget.classList.remove('is-tilting');
        e.currentTarget.style.setProperty('--rx', '0deg');
        e.currentTarget.style.setProperty('--ry', '0deg');
      }}
      onTouchStart={(e) => {
        const inDial = dialRef.current!.contains(e.target as Node);
        swipe.current = inDial ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        if (!swipe.current) return;
        const dx = e.changedTouches[0].clientX - swipe.current.x;
        const dy = e.changedTouches[0].clientY - swipe.current.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) choose((picked + (dx < 0 ? 1 : -1) + count) % count);
      }}
    >
      <div className="relative mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] px-5 pt-7 sm:px-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:pt-10 2xl:max-w-[1600px]">
        <h1 className="relative z-10 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:col-span-2 lg:text-4xl">{DIRECTIONS.length} ta kurs{total > 0 && `, ${total} ta video`}</h1>

        <div aria-hidden="true" className="relative min-h-[190px] [perspective:1100px] lg:order-last">
          <div className="c-emblem absolute left-1/2 top-1/2 h-0 w-0">
            <div className="absolute left-1/2 top-1/2 flex h-[min(68vw,34svh)] w-[min(68vw,34svh)] -translate-x-1/2 -translate-y-1/2 items-center justify-center lg:h-[min(40vw,66svh)] lg:w-[min(40vw,66svh)]">
              <span className="c-spin absolute -inset-[38%]"><CourseRosette key={course.id} name={course.name} className="h-full w-full" depth={5} /></span>
              <span className="s-star absolute inset-[14%]" style={{ background: course.ink }} />
              <span className="relative h-[34%] w-[34%]" style={{ color: course.room }}><Logo direction={course} className="h-full w-full" /></span>
            </div>
          </div>
        </div>

        <div className="relative z-10 self-center pb-2 lg:pb-0" aria-live={playing ? 'off' : 'polite'}>
          <h2 className="c-in c-name whitespace-nowrap font-extrabold leading-none tracking-[-0.05em]" style={{ '--fit': Math.min(1, 9.4 / course.name.length) } as CSSProperties}>{course.name}</h2>
          <p className="c-in mt-3 min-h-[5.1em] max-w-[34rem] text-lg font-medium leading-relaxed sm:min-h-[3.4em] lg:mt-6 lg:text-2xl lg:leading-normal" style={order(1)}>{course.detail}</p>
          <div className="c-in mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 lg:mt-9" style={order(2)}>
            <Link to={info.to} aria-label={`${course.name}: ${info.action}`} className="c-go flex h-14 items-center whitespace-nowrap rounded-full px-7 text-lg font-bold lg:h-16 lg:px-10 lg:text-xl">{info.action}</Link>
            {(info.count || info.price) && <span className="whitespace-nowrap text-xl font-extrabold tracking-tight lg:text-2xl">{[info.count, info.price].filter(Boolean).join(', ')}</span>}
            <span className="flex basis-full items-center gap-2.5 text-lg font-bold leading-snug">{info.state === 'open' ? <Play aria-hidden="true" className="h-5 w-5 shrink-0" fill="currentColor" strokeWidth={0} /> : <Lock aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={2.5} />}{ACCESS[info.state].label}</span>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="c-doors z-20">
        <span className="c-leaf is-left" style={{ backgroundImage: LEAF }} />
        <span className="c-leaf is-right" style={{ backgroundImage: LEAF }} />
        <span className="c-seal flex items-center justify-center" style={{ color: upcoming.front }}>
          <span className="s-star absolute inset-0 bg-[#0C1540]" />
          <Logo direction={upcoming} className="relative h-24 w-24" />
        </span>
      </div>

      <div
        className="relative z-30 mx-auto flex w-full max-w-[1360px] items-center gap-2 py-4 sm:px-10 lg:py-6 2xl:max-w-[1600px]"
        style={shut ? { '--ink': '#F4F7FB', '--room': '#14235C', color: '#F4F7FB' } as CSSProperties : undefined}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setResting(true); }}
        onPointerLeave={() => setResting(false)}
      >
        <div ref={dialRef} role="group" aria-label="Kursni tanlang" className="c-dial relative flex flex-1 overflow-x-auto px-3 py-1 sm:px-0 lg:justify-between">
          {DIRECTIONS.map((d, i) => (
            <button key={d.id} type="button" aria-label={d.name} title={d.name} aria-pressed={picked === i} onClick={() => choose(i)} className="c-pick h-[68px] w-[68px] shrink-0 p-1 lg:h-20 lg:w-20">
              <span className="s-star flex h-full w-full items-center justify-center"><Logo direction={d} className="h-[42%] w-[42%]" /></span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Avtomatik almashishni to'xtatish" : 'Avtomatik almashtirish'} className="mr-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-current sm:mr-0">
          {playing ? <Pause className="h-5 w-5" fill="currentColor" strokeWidth={0} /> : <Play className="ml-0.5 h-5 w-5" fill="currentColor" strokeWidth={0} />}
        </button>
      </div>
    </section>
  );
}

/* ---------- Hamma kurslar: madrasa peshtoqi, har kurs bitta hujra ---------- */

const GOALS = [
  { id: 'hammasi', name: 'Hammasi', courses: null },
  { id: 'sayt', name: 'Sayt yasash', courses: ['html-css', 'javascript', 'react', 'typescript', 'figma'] },
  { id: 'server', name: 'Server va baza', courses: ['python', 'django', 'nodejs', 'postgresql'] },
  { id: 'ilova', name: 'Mobil ilova', courses: ['flutter', 'figma'] },
  { id: 'kundalik', name: 'Ish va til', courses: ['excel', 'ingliz-tili'] },
] as const;

/** Shu kenglikdan boshlab hamma hujra bitta ekranda ko'rinadi, o'rin almashtirish shart emas */
const WHOLE = '(min-width: 1280px)';

function Wall() {
  const { access } = useCatalog();
  const infoOf = useCourseInfo();
  const [goal, setGoal] = useDraft<(typeof GOALS)[number]['id']>('kurs-turi', 'hammasi');
  const [whole, setWhole] = useState(() => window.matchMedia(WHOLE).matches);
  const [lit, setLit] = useState(prefersReducedMotion); // peshtoq ko'ringanda derazalar birma-bir yonadi
  const wallRef = useRef<HTMLUListElement>(null);
  const wanted = (GOALS.find((g) => g.id === goal) ?? GOALS[0]).courses as readonly string[] | null;
  const matches = useCallback((id: string) => !wanted || wanted.includes(id), [wanted]);

  useEffect(() => {
    const media = window.matchMedia(WHOLE);
    const change = () => setWhole(media.matches);
    media.addEventListener('change', change);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLit(true);
      observer.disconnect();
    }, { rootMargin: '0px 0px -25%' });
    observer.observe(wallRef.current!);
    return () => { media.removeEventListener('change', change); observer.disconnect(); };
  }, []);

  const shown = useMemo(() => {
    const rank = (id: string) => (whole || matches(id) ? 0 : 2) + (access(id) === 'locked' ? 1 : 0); // o'quvchining o'z kurslari oldinda
    return [...DIRECTIONS].sort((a, b) => rank(a.id) - rank(b.id));
  }, [access, matches, whole]);

  const choose = (id: typeof goal) => {
    // Katta ekranda chiroqlar almashadi, kichigida mos kurslar oldinga surilib chiqadi
    if (whole || !document.startViewTransition || prefersReducedMotion()) setGoal(id);
    else document.startViewTransition(() => flushSync(() => setGoal(id)));
  };

  return (
    <section aria-labelledby="all-title" className="c-front text-white">
      <div aria-hidden="true" className="c-frieze" />
      <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-12 sm:px-10 lg:pb-24 lg:pt-16 2xl:max-w-[1600px]">
        <h2 id="all-title" className="text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-6xl 2xl:text-7xl">Nimani o'rganmoqchisiz?</h2>
        <div role="group" aria-label="Yo'nalish" className="c-dial -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0 lg:mt-8">
          {GOALS.map((g) => (
            <button key={g.id} type="button" aria-pressed={goal === g.id} onClick={() => choose(g.id)} className={`c-goal h-12 shrink-0 rounded-full px-6 text-lg font-bold ${goal === g.id ? 'bg-[#F4B942] text-[#101B3F]' : 'bg-[#2A3A80] hover:bg-[#3A4FA3]'}`}>{g.name}</button>
          ))}
        </div>
        <p role="status" className="sr-only">{DIRECTIONS.filter((d) => matches(d.id)).length} ta kurs mos keldi</p>
        <ul ref={wallRef} className="c-wall mt-6 lg:mt-8">
          {shown.map((d, i) => {
            const info = infoOf(d.id);
            const on = lit && matches(d.id);
            return (
              <li key={d.id} className="c-cell" style={{ viewTransitionName: `kurs-${d.id}` } as CSSProperties}>
                <Link to={info.page} aria-label={[`${d.name}: ${d.about}`, info.count, info.price, ACCESS[info.state].label, info.tile].filter(Boolean).join('. ')} className={`c-tile ${on ? '' : 'is-dark'}`} style={{ '--room': d.room, '--ink': d.ink, '--late': `${i * 55}ms` } as CSSProperties}>
                  <span aria-hidden="true" className="c-bay" style={{ backgroundImage: SPANDREL }}>
                    <span className="c-frame">
                      <span className="c-niche">
                        <span className="c-halo"><CourseRosette name={d.name} className="" depth={5} /></span>
                        <span className="c-mark"><span className="s-star" /><Logo direction={d} className="" /></span>
                        <span className={`c-sill ${info.state === 'locked' ? 'is-plain' : ''}`}>{info.state === 'open' ? <Play className="h-4 w-4 shrink-0" fill="currentColor" strokeWidth={0} /> : <Lock className="h-4 w-4 shrink-0" strokeWidth={2.75} />}{info.state !== 'locked' && TILE_LABEL[info.state]}</span>
                      </span>
                    </span>
                  </span>
                  <span className="c-words block flex-1 px-3.5 pb-5 pt-4">
                    <span className="c-title block whitespace-nowrap font-extrabold leading-tight tracking-[-0.035em]" style={{ '--long': Math.max(7, d.name.length) } as CSSProperties}>{d.name}</span>
                    <span className="block text-base font-medium leading-snug text-[#B9C7EE]">{d.about}</span>
                    {(info.count || info.price) && <span className="c-cost mt-2.5 block text-[17px] font-bold leading-snug"><span className="block">{info.count}</span><span className="block whitespace-nowrap">{info.price}</span></span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Order() {
  return (
    <section aria-labelledby="order-title" className="bg-[#F4F7FB] text-[#101B3F]">
      <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-10 lg:py-24 2xl:max-w-[1600px]">
        <h2 id="order-title" className="text-3xl font-extrabold leading-tight tracking-[-0.03em] md:text-5xl">Kurs qanday ochiladi</h2>
        <ol className="mt-8 grid gap-7 md:grid-cols-3 md:gap-8 lg:mt-12">
          {ORDER.map((step, i) => (
            <li key={step.title} className="flex gap-5">
              <span aria-hidden="true" className="s-star flex h-16 w-16 shrink-0 items-center justify-center bg-[#F4B942] text-2xl font-extrabold lg:h-20 lg:w-20 lg:text-3xl">{i + 1}</span>
              <span className="lg:pt-1.5"><strong className="block text-2xl font-extrabold leading-tight tracking-tight">{step.title}</strong><span className="mt-1.5 block max-w-xs text-lg leading-snug text-[#56617F]">{step.text}</span></span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Courses() {
  return (
    <div className="premium">
      <style>{soonStyles}{showStyles}</style>
      <ArchShape />
      <Header />
      <main>
        <Showcase />

        <Wall />
        <Order />

      <section aria-labelledby="contact-title" className="relative overflow-hidden bg-[#F4B942] text-[#101B3F]">
        <div aria-hidden="true" className="s-tiles" style={{ backgroundImage: BAND }} />
        <div className="relative mx-auto flex max-w-[1360px] flex-col gap-8 px-5 py-14 sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:py-16">
          <div>
            <h2 id="contact-title" className="text-2xl font-bold tracking-tight sm:text-3xl">Bog'lanish uchun</h2>
            <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="mt-1 block whitespace-nowrap text-[clamp(2.1rem,6.6vw,5.75rem)] font-extrabold leading-[1.1] tracking-[-0.04em] tabular-nums">{PHONE}</a>
          </div>
          <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="s-call flex h-16 shrink-0 items-center justify-center gap-4 self-start rounded-full bg-[#14235C] pl-6 pr-9 text-xl font-bold text-white lg:self-center">
            <span aria-hidden="true" className="relative flex h-9 w-9 items-center justify-center">
              <span className="s-pulse absolute inset-0 rounded-full bg-[#F4B942] opacity-0" />
              <Phone className="s-ring relative h-6 w-6" />
            </span>
            Qo'ng'iroq qilish
          </a>
        </div>
      </section>
      </main>
    </div>
  );
}
