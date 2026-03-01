/* eslint-disable max-len */
import { Injectable } from '@nestjs/common';
import * as puppeteer from 'puppeteer';
import { PDFDocument } from 'pdf-lib';

interface ProductItem {
  metadata?: {
    value?: string;
  };
}

interface CheckupFormPdfData {
  // Customer info
  customerId: string | number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  customerSex?: string;
  customerBirthday: string;
  customerOccupation?: string;
  // Checkup fields
  skinType?: string;
  sensitivity?: string;
  skinColor?: string;
  corticoidSkinChange?: string;
  corticoidExpression?: string;
  acneCondition?: string;
  scarCondition?: string;
  otherSkinConditions?: string;
  causeOfAcne?: string[];
  products?: ProductItem[][];
  orderOfDayCare?: string[];
  orderOfNightCare?: string[];
  parallelTreatment?: string;
  expectedTreatmentTime?: string;
  firstMonths?: string | number;
  frequencyOfCheckupForFirstMonths?: string;
  fromMonth?: string | number;
  frequencyOfCheckupAfterFirstMonths?: string;
  frequencyOfCheckupAfterSuccessTreatment?: string;
}

@Injectable()
export class GenerateCheckupFormPdfService {
  async generateCheckupFormPdf(data: CheckupFormPdfData) {
    const footer = (pageNumber: string) => `
    <div style="position: fixed; bottom: 0; left: 0; right: 0">
   <div style="position: relative; color: white; height: 39px">
     <div
       style="
         position: absolute;
         right: 26px;
         color: var(--text-primary);
         font-size: 12px;
         font-weight: 500;
         line-height: 125%;
       "
     >
       ${pageNumber}
     </div>

     <!-- Blue SVG background -->
     <div
       style="position: absolute; left: 0; right: 0; bottom: 0; height: 39px"
     >
       <svg
         xmlns="http://www.w3.org/2000/svg"
         width="595"
         height="39"
         viewBox="0 0 595 39"
         fill="none"
       >
         <path
           d="M416.385 15.0538C419.404 18.2129 423.583 20 427.953 20H787.982V39H-50.0176V20H-49.9141V0H391.738C398.292 0 404.561 2.68061 409.09 7.41932L416.385 15.0538Z"
           fill="url(#paint0_linear_33088_8744)"
         />
         <defs>
           <linearGradient
             id="paint0_linear_33088_8744"
             x1="-50.0176"
             y1="19.5"
             x2="787.982"
             y2="19.5"
             gradientUnits="userSpaceOnUse"
           >
             <stop stop-color="#20C3F3" />
             <stop offset="1" stop-color="#5FD0F1" />
           </linearGradient>
         </defs>
       </svg>
     </div>

     <!-- Content -->
     <div
       style="
         position: absolute;
         bottom: 0;
         display: flex;
         justify-content: space-around;
         align-items: center;
         gap: 50px;
         height: 39px;
         padding-left: 24px;
         padding-right: 24px;
         color: white;
       "
     >
       <div class="footer-item-wrapper">
         <span>
           <svg
             xmlns="http://www.w3.org/2000/svg"
             width="12"
             height="12"
             viewBox="0 0 12 12"
             fill="none"
           >
             <path
               d="M4.19014 4.42661C4.53814 5.15142 5.01253 5.83075 5.61332 6.43153C6.21411 7.03232 6.89343 7.50672 7.61824 7.85472C7.68059 7.88465 7.71176 7.89962 7.7512 7.91112C7.89138 7.95198 8.06351 7.92263 8.18222 7.83762C8.21563 7.8137 8.24421 7.78512 8.30136 7.72797C8.47617 7.55316 8.56357 7.46576 8.65146 7.40862C8.9829 7.19312 9.41019 7.19312 9.74164 7.40862C9.82953 7.46576 9.91693 7.55316 10.0917 7.72797L10.1892 7.8254C10.4549 8.09112 10.5877 8.22398 10.6599 8.36667C10.8035 8.65045 10.8035 8.98559 10.6599 9.26937C10.5877 9.41206 10.4549 9.54492 10.1892 9.81064L10.1103 9.88946C9.84554 10.1543 9.71313 10.2867 9.53312 10.3878C9.33336 10.5 9.02312 10.5807 8.79401 10.58C8.58753 10.5794 8.44642 10.5393 8.1642 10.4592C6.6475 10.0288 5.21632 9.21651 4.02233 8.02252C2.82834 6.82853 2.0161 5.39735 1.58562 3.88066C1.50551 3.59843 1.46546 3.45732 1.46485 3.25085C1.46417 3.02174 1.54485 2.71149 1.65706 2.51174C1.75818 2.33172 1.89059 2.19932 2.1554 1.93451L2.23422 1.85569C2.49994 1.58997 2.6328 1.45711 2.77549 1.38493C3.05927 1.2414 3.3944 1.2414 3.67818 1.38493C3.82087 1.45711 3.95373 1.58997 4.21945 1.85569L4.31689 1.95312C4.49169 2.12793 4.57909 2.21533 4.63624 2.30322C4.85173 2.63466 4.85173 3.06195 4.63624 3.3934C4.57909 3.48129 4.49169 3.56869 4.31689 3.74349C4.25973 3.80065 4.23115 3.82922 4.20723 3.86263C4.12223 3.98135 4.09288 4.15348 4.13374 4.29365C4.14524 4.3331 4.1602 4.36427 4.19014 4.42661Z"
               stroke="white"
               stroke-width="0.75"
               stroke-linecap="round"
               stroke-linejoin="round"
             />
           </svg>
         </span>
         <span class="footer-item-text">1900 3147</span>
       </div>

       <div class="footer-item-wrapper">
         <svg
           xmlns="http://www.w3.org/2000/svg"
           width="12"
           height="12"
           viewBox="0 0 12 12"
           fill="none"
         >
           <g clip-path="url(#clip0_33080_6249)">
             <path
               d="M6 1C7.25064 2.36918 7.96138 4.14602 8 6C7.96138 7.85398 7.25064 9.63082 6 11M6 1C4.74936 2.36918 4.03862 4.14602 4 6C4.03862 7.85398 4.74936 9.63082 6 11M6 1C3.23858 1 1 3.23858 1 6C1 8.76142 3.23858 11 6 11M6 1C8.76142 1 11 3.23858 11 6C11 8.76142 8.76142 11 6 11M1.25001 4.5H10.75M1.25 7.5H10.75"
               stroke="white"
               stroke-width="0.75"
               stroke-linecap="round"
               stroke-linejoin="round"
             />
           </g>
           <defs>
             <clipPath id="clip0_33080_6249">
               <rect width="12" height="12" fill="white" />
             </clipPath>
           </defs>
         </svg>
         <span class="footer-item-text">o2skin.vn</span>
       </div>

       <div class="footer-item-wrapper">
         <svg
           xmlns="http://www.w3.org/2000/svg"
           width="12"
           height="12"
           viewBox="0 0 12 12"
           fill="none"
         >
           <path
             d="M1 3.5L5.08246 6.35772C5.41304 6.58913 5.57834 6.70484 5.75813 6.74965C5.91695 6.78924 6.08305 6.78924 6.24187 6.74965C6.42166 6.70484 6.58695 6.58913 6.91754 6.35772L11 3.5M3.4 10H8.6C9.44008 10 9.86012 10 10.181 9.83651C10.4632 9.6927 10.6927 9.46323 10.8365 9.18099C11 8.86012 11 8.44008 11 7.6V4.4C11 3.55992 11 3.13988 10.8365 2.81901C10.6927 2.53677 10.4632 2.3073 10.181 2.16349C9.86012 2 9.44008 2 8.6 2H3.4C2.55992 2 2.13988 2 1.81901 2.16349C1.53677 2.3073 1.3073 2.53677 1.16349 2.81901C1 3.13988 1 3.55992 1 4.4V7.6C1 8.44008 1 8.86012 1.16349 9.18099C1.3073 9.46323 1.53677 9.6927 1.81901 9.83651C2.13988 10 2.55992 10 3.4 10Z"
             stroke="white"
             stroke-width="0.75"
             stroke-linecap="round"
             stroke-linejoin="round"
           />
         </svg>
         <span class="footer-item-text">hotro@o2skin.vn</span>
       </div>
     </div>
   </div>
 </div>
 `;

    const header = `
  <div>
   <div
     style="
       display: flex;
       justify-content: space-between;
       align-items: center;
       margin-top: 10px;
       margin-bottom: 10px;
     "
   >
     <img
       src="https://upload.o2skin.asia/media/1755944910783-1755944910299"
       alt="O2 SKIN"
       style="width: 39px; height: 15px"
     />
     <div style="font-size: 10px; font-weight: 700; color: var(--brand)">
       Phòng Khám Chuyên Khoa Da Liễu O2 SKIN
     </div>
   </div>
   <div
     style="
       width: 100%;
       height: 1px;
       background-color: #e1f9ff;
       border-radius: 4px;
     "
   ></div>
 </div>
 `;

    const pageTemplate = (pageNumber: string, body: string) => `
 <!DOCTYPE html>
 <html lang="vi">
   <head>
    <meta charset="UTF-8" />
 <title>Phiếu Khám & Tư Vấn</title>
 <link rel="preconnect" href="https://fonts.googleapis.com" />
 <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
 <link
   href="https://fonts.googleapis.com/css2?family=Inter:wght@100;200;300;400;500;600;700;800;900&display=swap"
   rel="stylesheet"
 />
 <style>
/* Custom Color Variables */
   :root {
     --brand: #20c3f3;
     --brand-dark: #00576c;
     --text-primary: #1f2937;
     --text-secondary: #344054;
     --bg-primary: #ffffff;
     --bg-secondary: #f9fafb;
     --bg-tertiary: #f2f4f7;
     --border-tertiary: #f2f4f7;
   }

   body {
     font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI",
       Roboto, "Helvetica Neue", Arial, sans-serif;
     background: var(--bg-primary);
     color: var(--text-primary);
     line-height: 1.6;
     font-feature-settings: "cv02", "cv03", "cv04", "cv11";
     font-variation-settings: "opsz" 14;
     padding-left: 20px;
     padding-right: 20px;
     display: flex;
     flex-direction: column;
     gap: 18px;
     margin: 0;
   }

   .section-wrapper {
     background-color: var(--bg-secondary);
     border-radius: 0 0 16px 16px;
     overflow: hidden;
     padding: 12px;
     display: flex;
     flex-direction: column;
     gap: 4px;
   }

   .label {
     color: var(--text-primary);
     font-size: 13px;
     font-weight: 600;
     line-height: 125%;
   }

   .body-text {
     color: var(--text-primary);
     font-size: 13px;
     font-style: normal;
     font-weight: 400;
     line-height: 125%;
   }

   .heading-wrapper {
     position: relative;
     height: 33px;
   }

   .heading {
     position: absolute;
     top: 5px;
     left: 11px;
     font-size: 15px;
     font-weight: 700;
     color: #fff;
   }

   .sub-heading {
     color: var(--brand-dark);
     font-size: 14px;
     font-style: normal;
     font-weight: 700;
     line-height: 125%;
     position: absolute;
     top: 5px;
     left: 11px;
   }

   .table-heading {
     font-size: 11px;
     font-style: normal;
     font-weight: 700;
     line-height: 125%;
     position: absolute;
     top: 50%;
     left: 50%;
     transform: translate(-55%, -50%);
     white-space: nowrap;
   }

   .card {
     border-radius: 12px;
     background: #fff;
     overflow: hidden;
     border: 0;
     border-bottom: 1px solid rgba(16, 24, 40, 0.1);
     padding-top: 0.75rem;
     padding-bottom: 0.75rem;
     padding-left: 1rem;
     padding-right: 1rem;
   }

   .two-column {
     display: grid;
     grid-template-columns: repeat(2, minmax(0, 1fr));
     column-gap: 1rem;
   }

   .span-two-column {
     grid-column: span 2 / span 2;
   }

   .chip-wrapper {
     display: flex;
     justify-content: flex-start;
     align-items: center;
     gap: 10px;
     flex-wrap: wrap;
   }

   .chip {
     display: flex;
     padding: 0 12px;
     justify-content: center;
     align-items: center;
     gap: 10px;
     border-radius: 20px;
     background: var(--bg-tertiary);
     font-size: 13px;
     font-weight: 400;
     color: var(--text-secondary);
   }

   .note {
     color: var(--brand-dark);
     font-size: 13px;
     font-style: normal;
     font-weight: 400;
     line-height: 125%;
   }

   .style-italic {
     font-style: italic;
   }

   .footer-text {
     color: #fff;
     font-size: 11px;
     font-weight: 500;
     line-height: 125%;
   }

   .page-number {
     color: var(--text-primary);
     font-size: 12px;
     font-weight: 500;
     line-height: 125%;
   }

   .flex-col {
     display: flex;
     flex-direction: column;
     align-items: center;
   }

   .routine-title-wrapper {
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     gap: 8px;
     width: 195px;
     margin-bottom: 20px;
   }
   .routine-title {
     font-size: 14px;
     font-weight: 700;
     text-align: center;
   }

   .routine-step-wrapper {
     display: flex;
     align-items: center;
     gap: 8px;
     width: 241px;
     border-radius: 9999px;
     background-color: rgba(55, 200, 242, 0.2);
   }

    .night-routine-step-wrapper {
     display: flex;
     align-items: center;
     gap: 8px;
     width: 241px;
     border-radius: 9999px;
     background-color: #EFE3FF;
   }

   .routine-step-number {
     width: 36px;
     height: 36px;
     border-radius: 9999px;
     background-color: #37c8f2;
     display: flex;
     align-items: center;
     justify-content: center;
     font-size: 12px;
     font-weight: 700;
     color: white;
   }

   .routine-step-text {
     font-size: 12px;
     font-weight: 500;
   }

   .footer-item-wrapper {
     display: flex;
     align-items: center;
     flex-direction: row;
     gap: 8px;
   }
   .footer-item-text {
     color:#FFF; font-size:11px; font-weight:500; line-height:125%;
   }
 </style>
   </head>
   <body>
   ${header}
    ${body}
     ${footer(pageNumber)}
   </body>
 </html>
     `;

    const page1 = pageTemplate(
      '01',
      `
<div style="text-align: center; margin-bottom: 8px; margin-top: 17px">
   <div style="font-size: 20px; font-weight: 700">
     PHIẾU KHÁM VÀ TƯ VẤN LẦN ĐẦU
   </div>
   <div style="font-size: 18px; font-weight: 700; color: var(--brand)">
     ĐIỀU TRỊ MỤN
   </div>
 </div>

 <div>
   <div class="heading-wrapper">
     <svg
       xmlns="http://www.w3.org/2000/svg"
       width="541"
       height="33"
       viewBox="0 0 541 33"
       fill="none"
     >
       <path
         d="M0 33H541L303.5 33L290.967 11.7905C286.649 4.48316 278.793 0 270.305 0L12 0C5.37258 0 0 5.37258 0 12V33Z"
         fill="#20C3F3"
       />
     </svg>
     <div class="heading">PHẦN 1: THÔNG TIN KHÁCH HÀNG</div>
   </div>
   <div class="section-wrapper">
     <div class="two-column">
       <div>
         <span class="label">Họ tên: </span
         ><span class="body-text">${data.customerName}</span>
       </div>
       <div>
         <span class="label">Mã khách hàng: </span
         ><span class="body-text">${data.customerId}</span>
       </div>
       <div>
         <span class="label">Ngày sinh: </span
         ><span class="body-text">${data.customerBirthday}</span>
       </div>
       <div>
         <span class="label">Giới tính: </span
         ><span class="body-text">${data.customerSex}</span>
       </div>
       <div class="span-two-column">
         <span class="label">Địa chỉ: </span
         ><span class="body-text">${data.customerAddress}</span>
       </div>
       <div class="span-two-column">
         <span class="label">Số điện thoại: </span
         ><span class="body-text">${data.customerPhone}</span>
       </div>
       <div class="span-two-column">
         <span class="label">Nghề nghiệp: </span
         ><span class="body-text">${data.customerOccupation}</span>
       </div>
     </div>
   </div>
 </div>

 <div>
   <div class="heading-wrapper">
     <svg
       xmlns="http://www.w3.org/2000/svg"
       width="541"
       height="33"
       viewBox="0 0 541 33"
       fill="none"
     >
       <path
         d="M0 33H541L303.5 33L290.967 11.7905C286.649 4.48316 278.793 0 270.305 0L12 0C5.37258 0 0 5.37258 0 12V33Z"
         fill="#20C3F3"
       />
     </svg>
     <div class="heading">PHẦN 2: KẾT QUẢ KHÁM</div>
   </div>
   <div>
     <div>
       <div class="heading-wrapper">
         <svg
           xmlns="http://www.w3.org/2000/svg"
           width="541"
           height="33"
           viewBox="0 0 541 33"
           fill="none"
         >
           <path
             d="M0 33H541L477 33L464.467 11.7905C460.149 4.48316 452.293 0 443.805 0L0 0V33Z"
             fill="#CFF3FE"
           />
         </svg>
         <div class="sub-heading">I. BÁC SĨ ĐÁNH GIÁ TÌNH TRẠNG DA</div>
       </div>

       <div class="section-wrapper">
       ${[
        {
          label: 'Loại da',
          value: data.skinType || '',
        },
        {
          label: 'Độ nhạy cảm',
          value: data.sensitivity || '',
        },
        {
          label: 'Sắc tố da',
          value: data.skinColor || '',
        },
        {
          label: 'Thể tai biến da do Corticoid',
          value: data.corticoidSkinChange || '',
        },
        {
          label: 'Biểu hiện tai biến Corticoid',
          value: data.corticoidExpression || '',
        },
        {
          label: 'Tình trạng mụn',
          value: data.acneCondition || '',
        },
        {
          label: 'Tình trạng sẹo',
          value: data.scarCondition || '',
        },
        {
          label: 'Tình trạng da khác cần quan tâm',
          value: data.otherSkinConditions || '',
        },
      ].map((item) => `
   <div class="card two-column">
           <div class="label">${item.label} :</div>
           <div class="chip-wrapper">
             <div class="chip">${item.value || ''}</div>
           </div>
         </div>
  `).join('')}
        
       </div>
     </div>
   </div>
 </div>
`,

    );

    const page2 = pageTemplate('02', `
   <div>
       <div class="heading-wrapper">
         <svg
           xmlns="http://www.w3.org/2000/svg"
           width="541"
           height="33"
           viewBox="0 0 541 33"
           fill="none"
         >
           <path
             d="M0 33H541L477 33L464.467 11.7905C460.149 4.48316 452.293 0 443.805 0L0 0V33Z"
             fill="#CFF3FE"
           />
         </svg>
         <div class="sub-heading">II. BÁC SĨ ĐÁNH GIÁ NGUYÊN NHÂN</div>
       </div>
       <div class="section-wrapper">
         <div class="card two-column">
           <div class="label">Nguyên nhân chính gây mụn :</div>
          <div class="chip-wrapper">
          ${(data.causeOfAcne || []).map((item) => `
          <div class="chip">${item}</div>
          `).join('')}
          </div>
         </div>
       </div>
     </div>
      <div>
       <div class="heading-wrapper">
         <svg
           xmlns="http://www.w3.org/2000/svg"
           width="541"
           height="33"
           viewBox="0 0 541 33"
           fill="none"
         >
           <path
             d="M0 33H541L477 33L464.467 11.7905C460.149 4.48316 452.293 0 443.805 0L0 0V33Z"
             fill="#CFF3FE"
           />
         </svg>
         <div class="sub-heading">
           III. BÁC SĨ ĐÁNH GIÁ SẢN PHẨM ĐANG SỬ DỤNG
         </div>
       </div>
       <div class="section-wrapper">
         <div>
           <div style="display: flex; align-items: center; gap: 4px; height: 40px">
             <div style="width: 91px"></div>
             <div class="heading-wrapper">
               <svg
                 xmlns="http://www.w3.org/2000/svg"
                 width="158"
                 height="37"
                 viewBox="0 0 158 39"
                 fill="none"
               >
                 <path
                   d="M0 12C0 5.37258 5.37258 0 12 0H120.904C129.31 0 137.103 4.3976 141.448 11.593L158 39H0V12Z"
                   fill="#CFF3FE"
                 />
               </svg>
               <div class="table-heading" style="color: var(--brand-dark)">
                 Tên
               </div>
             </div>
             <div class="heading-wrapper">
               <svg
                 xmlns="http://www.w3.org/2000/svg"
                 width="158"
                 height="37"
                 viewBox="0 0 158 37"
                 fill="none"
               >
                 <path
                   d="M0 12C0 5.37258 5.37258 0 12 0H121.275C129.479 0 137.115 4.19101 141.521 11.1121L158 37H0V12Z"
                   fill="#45CAF2"
                 />
               </svg>
               <div class="table-heading" style="color: #fff">
                 Khuyến cáo của Bác sĩ
               </div>
             </div>
             <div class="heading-wrapper">
               <svg
                 xmlns="http://www.w3.org/2000/svg"
                 width="100"
                 height="37"
                 viewBox="0 0 100 39"
                 fill="none"
               >
                 <path
                   d="M0 12C0 5.37258 5.37258 0 12 0H68.5732C78.522 0 87.4393 6.1381 90.9914 15.4312L100 39H0V12Z"
                   fill="#CFF3FE"
                 />
               </svg>
               <div class="table-heading">Ghi chú</div>
             </div>
           </div>

          <div
          style="display: flex; flex-direction: column; gap: 4px"
          >
            ${(data.products || []).map((item) => `
                 <div
             class="card"
             style="display: flex; align-items: center; gap: 8px"
           >
                <div
               class="label"
               style="width: 80px; font-size: 11px; font-weight: 500"
             >
               ${item[0]?.metadata?.value || ''}
             </div>

             <div
               class="chip-wrapper"
               style="
                 display: flex;
                 justify-content: flex-start;
                 width: 158px;
                 border-left: 1px solid var(--border-tertiary);
                 padding-left: 4px;
                 box-sizing: border-box;
                 min-height: 24px;
               "
             >
               <div class="chip" style="font-size: 11px">
                 ${item?.[1]?.metadata?.value || ''}
               </div>
             </div>
             <div
               class="body-text"
               style="
                 width: 158px;
                 color: var(--text-secondary);
                 font-size: 11px;
                 font-weight: 400;
                 border-left: 1px solid var(--border-tertiary);
                 padding-left: 4px;
                 box-sizing: border-box;
                 min-height: 24px;
                display: flex;
                flex-direction: row;
                align-items: center;
               "
             >
               <div>${item?.[5]?.metadata?.value || ''}</div>
             </div>

             <div class="body-text" style="display: flex; justify-content:
             flex-start; width: 100px; border-left: 1px solid
             var(--border-tertiary); margin-left: 4px;padding-left: 4px; box-sizing: border-box;
             min-height: 24px;
             ">
             <div>&nbsp;</div>
               </div></div>
                `).join('')}
                </div>
         
         </div>
       </div>
     </div>
 `);

    const page3 = pageTemplate('03', `
<div class="two-column">
       <!-- DAY ROUTINE -->
       <div class="flex-col">
         <!-- Day Title -->
         <div class="routine-title-wrapper">
           <svg
             xmlns="http://www.w3.org/2000/svg"
             width="24"
             height="24"
             viewBox="0 0 24 24"
             fill="none"
           >
             <path
               d="M12.0006 17.9715C15.2932 17.9715 17.9721 15.2927 17.9721 12C17.9721 8.70735 15.2932 6.0285 12.0006 6.0285C8.70792 6.0285 6.02908 8.70735 6.02908 12C6.02908 15.2927 8.70792 17.9715 12.0006 17.9715Z"
               fill="#FFD10A"
             />
             <path
               d="M11.3651 3.32687C11.3651 3.67827 11.6491 3.96236 12.0005 3.96236C12.3519 3.96236 12.636 3.67827 12.636 3.32687V0.635485C12.636 0.284086 12.3519 0 12.0005 0C11.6491 0 11.3651 0.284086 11.3651 0.635485V3.32687Z"
               fill="#FFD10A"
             />
             <path
               d="M11.3651 20.6732V23.3646C11.3651 23.716 11.6491 24.0001 12.0005 24.0001C12.3519 24.0001 12.636 23.716 12.636 23.3646V20.6732C12.636 20.3218 12.3519 20.0377 12.0005 20.0377C11.6491 20.0377 11.3651 20.3218 11.3651 20.6732Z"
               fill="#FFD10A"
             />
             <path
               d="M7.66398 5.12379C7.77123 5.12379 7.88076 5.0964 7.98116 5.03822C8.28464 4.86252 8.3896 4.47461 8.2139 4.16999L6.86764 1.83912C6.69194 1.53564 6.30289 1.43068 5.99941 1.60638C5.69593 1.78208 5.59096 2.16999 5.76666 2.47461L7.11293 4.80548C7.23045 5.0097 7.44379 5.12379 7.66398 5.12379Z"
               fill="#FFD10A"
             />
             <path
               d="M16.0188 18.9619C15.7153 19.1376 15.6103 19.5255 15.786 19.8301L17.1323 22.1609C17.2498 22.3652 17.4632 22.4793 17.6834 22.4793C17.7906 22.4793 17.9001 22.4519 18.0005 22.3937C18.304 22.218 18.409 21.8301 18.2333 21.5255L16.887 19.1946C16.7113 18.8911 16.3234 18.7862 16.0188 18.9619Z"
               fill="#FFD10A"
             />
             <path
               d="M1.60696 5.99996C1.43126 6.30344 1.53622 6.69249 1.8397 6.86819L4.17057 8.21446C4.27097 8.27264 4.37936 8.30002 4.48775 8.30002C4.7068 8.30002 4.92128 8.18593 5.0388 7.98171C5.2145 7.67823 5.10954 7.28918 4.80606 7.11348L2.47519 5.76722C2.17171 5.59152 1.78266 5.69534 1.60696 5.99996Z"
               fill="#FFD10A"
             />
             <path
               d="M22.1603 17.133L19.8294 15.7867C19.526 15.611 19.1369 15.7148 18.9612 16.0194C18.7855 16.3229 18.8905 16.712 19.194 16.8877L21.5248 18.2339C21.6252 18.2921 21.7336 18.3195 21.842 18.3195C22.061 18.3195 22.2755 18.2054 22.3931 18.0012C22.5688 17.6977 22.4638 17.3087 22.1603 17.133Z"
               fill="#FFD10A"
             />
             <path
               d="M3.96172 12C3.96172 11.6486 3.67764 11.3646 3.32624 11.3646H0.634844C0.283445 11.3646 -0.000640869 11.6486 -0.000640869 12C-0.000640869 12.3514 0.283445 12.6355 0.634844 12.6355H3.32624C3.67764 12.6355 3.96172 12.3514 3.96172 12Z"
               fill="#FFD10A"
             />
             <path
               d="M23.3651 11.3646H20.6737C20.3223 11.3646 20.0382 11.6486 20.0382 12C20.0382 12.3514 20.3223 12.6355 20.6737 12.6355H23.3651C23.7165 12.6355 24.0006 12.3514 24.0006 12C24.0006 11.6486 23.7165 11.3646 23.3651 11.3646Z"
               fill="#FFD10A"
             />
             <path
               d="M4.17057 15.7866L1.8397 17.1329C1.53622 17.3086 1.43126 17.6965 1.60696 18.0011C1.72448 18.2053 1.93782 18.3194 2.15801 18.3194C2.26526 18.3194 2.37479 18.292 2.47519 18.2339L4.80606 16.8876C5.10954 16.7119 5.2145 16.324 5.0388 16.0194C4.8631 15.7159 4.47405 15.6109 4.17057 15.7866Z"
               fill="#FFD10A"
             />
             <path
               d="M21.5248 5.76721L19.194 7.11348C18.8905 7.28918 18.7855 7.67708 18.9612 7.9817C19.0787 8.18593 19.2921 8.30002 19.5123 8.30002C19.6207 8.30002 19.729 8.27264 19.8294 8.21445L22.1603 6.86819C22.4638 6.69249 22.5688 6.30457 22.3931 5.99995C22.2174 5.69647 21.8283 5.59151 21.5248 5.76721Z"
               fill="#FFD10A"
             />
             <path
               d="M7.11293 19.1935L5.76666 21.5244C5.59096 21.8278 5.69593 22.2169 5.99941 22.3926C6.09981 22.4508 6.20819 22.4782 6.31658 22.4782C6.53563 22.4782 6.75012 22.3641 6.86764 22.1599L8.2139 19.829C8.3896 19.5255 8.28578 19.1365 7.98116 18.9608C7.67768 18.7851 7.28863 18.8889 7.11293 19.1935Z"
               fill="#FFD10A"
             />
             <path
               d="M16.0189 5.03933C16.1193 5.09751 16.2276 5.12489 16.336 5.12489C16.5551 5.12489 16.7696 5.01081 16.8871 4.80658L18.2333 2.47572C18.409 2.17224 18.3052 1.78318 18.0006 1.60748C17.6971 1.43179 17.3081 1.53561 17.1324 1.84023L15.7861 4.1711C15.6104 4.47458 15.7142 4.86363 16.0189 5.03933Z"
               fill="#FFD10A"
             />
           </svg>
           <div class="routine-title">
             THỦ TỤC CHĂM SÓC DA BAN NGÀY CẦN ĐIỀU CHỈNH
           </div>
         </div>

         <!-- Steps -->
         <div
         style="display: flex; flex-direction: column; gap: 12px">
        ${this.padArray(data.orderOfDayCare ?? []).map((item, index) => `
          <div class="routine-step-wrapper"
          style="opacity: ${item ? 1 : 0.5}"
          >
           <div class="routine-step-number">${index + 1}</div>
           <div class="routine-step-text">${item ?? ''}</div>
         </div>
          `).join('')}
          </div>
       </div>

       <!-- NIGHT ROUTINE -->
       <div class="flex-col">
         <!-- Night Title -->
         <div class="routine-title-wrapper">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <path d="M8.37785 14.081C7.23316 11.2858 7.0314 8.26787 7.7936 5.35219C8.3064 3.39065 9.25914 1.55382 10.5468 0C10.1811 0.112088 9.81958 0.239587 9.4637 0.385301C3.20641 2.94791 0.201059 10.1229 2.76366 16.3788C4.00503 19.4094 6.35187 21.7758 9.37263 23.041C12.3934 24.3062 15.7266 24.3202 18.7572 23.0789C19.1131 22.9331 19.4605 22.772 19.7996 22.5941C17.7918 22.3895 15.8247 21.7478 14.0831 20.7096C11.4953 19.167 9.52255 16.8748 8.37645 14.0796L8.37785 14.081Z" fill="#FFD10A"/>
  <path d="M14.6884 12.9558L14.1434 14.9902L16.0895 14.186L17.8549 15.3335L17.6909 13.2332L19.3274 11.9078L17.2804 11.4146L16.5252 9.44885L15.424 11.2437L13.3209 11.3543L14.6884 12.9558Z" fill="#A0E1F2"/>
  <path d="M20.4287 4.77463L19.623 3.69159L19.2531 4.9904L17.9753 5.42194L19.0948 6.17433L19.1102 7.52358L20.1723 6.69133L21.4599 7.09345L20.9961 5.82546L21.7765 4.7256L20.4287 4.77463Z" fill="#A0E1F2"/>
</svg>
           <div class="routine-title">
             THỦ TỤC CHĂM SÓC DA BAN ĐÊM CẦN ĐIỀU CHỈNH
           </div>
         </div>

         <!-- Steps -->
         <div
         style="display: flex; flex-direction: column; gap: 12px">
        ${this.padArray(data.orderOfNightCare ?? []).map((item, index) => `
          <div class="night-routine-step-wrapper"
          style="opacity: ${item ? 1 : 0.5}"
          >
           <div class="routine-step-number"
           style="background-color: #8A38F5"
           >${index + 1}</div>
           <div class="routine-step-text"
           >
           ${item ?? ''}</div>
         </div>
          `).join('')}
          </div>
       </div>
     </div>
`);

    const page4 = pageTemplate('04', `
<div>
       <div class="heading-wrapper">
         <svg
           xmlns="http://www.w3.org/2000/svg"
           width="541"
           height="33"
           viewBox="0 0 541 33"
           fill="none"
         >
           <path
             d="M0 33H541L477 33L464.467 11.7905C460.149 4.48316 452.293 0 443.805 0L0 0V33Z"
             fill="#CFF3FE"
           />
         </svg>
         <div class="sub-heading">
           IV. KẾ HOẠCH ĐIỀU TRỊ ĐÃ THỐNG NHẤT VỚI KHÁCH HÀNG
         </div>
       </div>

       <div class="section-wrapper">
       ${[
        {
          label: 'Vấn đề khó chịu :',
          value: '',
        },
        {
          label: 'Chỉ định: Điều trị song song',
          value: data.parallelTreatment || '',
        },
        {
          label: 'Thời gian điều trị dự kiến',
          value: data.expectedTreatmentTime || '',
        },
        {
          label: `Tần suất khám trong ${data.firstMonths || ''} tháng đầu tiên`,
          value: data.frequencyOfCheckupForFirstMonths || '',
        },
        {
          label: `Tần suất khám từ tháng thứ ${data.fromMonth || ''}`,
          value: data.frequencyOfCheckupAfterFirstMonths || '',
        },
        {
          label: 'Tần suất khám sau khi điều trị thành công',
          value: data.frequencyOfCheckupAfterSuccessTreatment || '',
        },
      ].map((item) => `
        <div class="card two-column">
          <div class="label">${item.label}</div>
          <div class="body-text">${item.value}</div>
        </div>
        `).join('')
      }

       </div>

       <p class="note style-italic">
         “Trên đây là phác đồ điều trị dự kiến, liệu trình có thể thay đổi
         tùy theo mức độ đáp ứng và sự tuân thủ điều trị của mỗi cá nhân.”
       </p>

       <p class="note">
         Thời gian điều trị của bạn có thể kéo dài hơn hoặc dễ bị tái phát
         sau điều trị vì mụn nặng
       </p>

       <p class="note">
         <span style="font-weight: 700">Lưu ý:</span> Sau khi điều trị mụn
         thành công, khách hàng cần gặp Bác sĩ để được hướng dẫn giải pháp
         duy trì kết quả điều trị tại nhà và kiểm soát các yếu tố nguy cơ
         tránh mụn tái phát.
       </p>
     </div>
`);

    // 2. Launch Puppeteer and render PDF
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const pdfBuffers = await Promise.all([page1, page2, page3, page4].map(async (html) => {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });

      const bodyHandle = await page.$('body');
      if (!bodyHandle) throw new Error('Body not found');

      const box = await bodyHandle.boundingBox();
      if (!box) throw new Error('Could not get bounding box');

      return page.pdf({
        width: '595px',
        height: box.height + 80 < 842 ? 842 : box.height + 80,
        printBackground: true,
      });
    }));

    const mergedPdf = await PDFDocument.create();

    // eslint-disable-next-line no-restricted-syntax
    for (const buffer of pdfBuffers) {
      const pdf = await PDFDocument.load(buffer);
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    const pdfBuffer = await mergedPdf.save();

    // const outputDir = path.join(process.cwd(), 'generated-pdfs');
    // if (!fs.existsSync(outputDir)) {
    //   fs.mkdirSync(outputDir, { recursive: true });
    // }

    // const filename = `medical-report-${Date.now()}.pdf`;
    // const filepath = path.join(outputDir, filename);
    // fs.writeFileSync(filepath, pdfBuffer);

    await browser.close();

    return pdfBuffer;
  }

  private padArray(arr, minLength = 13, fillValue = null) {
    while (arr.length < minLength) {
      arr.push(fillValue);
    }
    return arr;
  }
}
