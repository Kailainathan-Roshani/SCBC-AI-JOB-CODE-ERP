import {DOCS} from './data.js';
export const RX={
 mobile:/^(?:\+94|0)7\d{8}$/,            // 07XXXXXXXX or +947XXXXXXXX
 tel:/^(?:\+94|0)[1-9]\d{8}$/,           // 0XXXXXXXXX landline
 email:/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
 nic:/^(\d{9}[VvXx]|\d{12})$/,
 tin:/^\d{9,12}$/, vat:/^\d{9,12}(-?\d{4})?$/,
 passport:/^[A-Za-z]\d{7}$/, acc:/^\d{6,20}$/,
 biz:/^[\w\u0B80-\u0BFF\u0D80-\u0DFF .'&,()\/-]{2,100}$/,
 person:/^[A-Za-z\u0B80-\u0BFF\u0D80-\u0DFF .'-]{2,80}$/,
 brn:/^[A-Za-z0-9\/\- ]{3,20}$/};
export const ALLOWED=['application/pdf','image/jpeg','image/png'],MAX_PDF=3*1024*1024,MAX_IMG=10*1024*1024;
const today=()=>new Date().toISOString().slice(0,10);
export function fileErr(list){for(const x of list){if(!ALLOWED.includes(x.type))return `${x.name}: only PDF, JPG, JPEG, PNG allowed`;if(x.size>(x.type==='application/pdf'?MAX_PDF:MAX_IMG))return `${x.name}: ${x.type==='application/pdf'?'PDF max 3 MB':'image too large'}`}return ''}
export function validate(f,owners,files){
 const e={},t=v=>String(v??'').trim();
 const need=(k,m='This field is required')=>{if(!t(f[k])){e[k]=m;return false}return true};
 const fmt=(k,rx,m)=>{if(t(f[k])&&!rx.test(t(f[k])))e[k]=m};
 if(need('name'))fmt('name',RX.biz,'Enter a valid name (2–100 characters)');
 need('businessType','Select a business type');need('activity','Select principal activity');
 if(need('tin'))fmt('tin',RX.tin,'TIN must be 9–12 digits');
 need('vatRegistered','Select Yes or No');
 if(f.vatRegistered==='Yes'&&need('vat','VAT number is required'))fmt('vat',RX.vat,'Invalid VAT number (e.g. 123456789-7000)');
 if(f.businessType&&f.businessType!=='Sole Proprietorship')need('brn','Registration number is required');
 fmt('brn',RX.brn,'Invalid registration number');
 if(f.established&&f.established>today())e.established='Date cannot be in the future';
 if(need('a1')&&t(f.a1).length<3)e.a1='Enter a valid address';
 ['a2','a3','a4'].forEach(k=>{if(t(f[k]).length>100)e[k]='Max 100 characters'});
 need('district','Select a district');need('ds','Divisional Secretariat is required');need('gn','Grama Niladhari Division is required');
 fmt('tel',RX.tel,'Invalid number (e.g. 0262221234)');
 if(need('mobile'))fmt('mobile',RX.mobile,'Invalid mobile (e.g. 0771234567 or +94771234567)');
 if(need('email'))fmt('email',RX.email,'Invalid email address');
 if(t(f.website)){try{const u=new URL(t(f.website));if(!/^https?:$/.test(u.protocol)||!u.hostname.includes('.'))throw 0}catch{e.website='Enter a valid URL (https://example.com)'}}
 need('ownership','Select ownership type');
 if(f.ownership==='Owned'&&need('deedNo','Deed number is required'))fmt('deedNo',/^[A-Za-z0-9\/\- ]{2,30}$/,'Invalid deed number');
 if(f.ownership&&f.ownership!=='Owned'){
  if(need('leaseNo','Lease agreement number is required'))fmt('leaseNo',/^[A-Za-z0-9\/\- ]{2,30}$/,'Invalid lease number');
  if(need('leaseExpiry','Lease expiry date is required')&&f.leaseExpiry<=today())e.leaseExpiry='Lease must expire in the future'}
 if(need('premisesAddress')&&t(f.premisesAddress).length<5)e.premisesAddress='Enter a complete address';
 owners.forEach((o,i)=>{const k=n=>`o${i}_${n}`,v=n=>t(o[n]),r=(n,m='This field is required')=>{if(!v(n)){e[k(n)]=m;return false}return true};
  if(r('name'))if(!RX.person.test(v('name')))e[k('name')]='Letters only (2–80 characters)';
  if(o.nationality==='Sri Lankan'){if(r('nic','NIC is required'))if(!RX.nic.test(v('nic')))e[k('nic')]='Use 123456789V or 12-digit NIC'}
  else if(r('passport','Passport number is required for foreign nationals'))if(!RX.passport.test(v('passport')))e[k('passport')]='Invalid passport (e.g. N1234567)';
  if(v('passport')&&!RX.passport.test(v('passport')))e[k('passport')]='Invalid passport (e.g. N1234567)';
  r('designation','Select a designation');
  if(r('contact'))if(!RX.mobile.test(v('contact'))&&!RX.tel.test(v('contact')))e[k('contact')]='Invalid contact number';
  if(v('email')&&!RX.email.test(v('email')))e[k('email')]='Invalid email address';
  if(r('address')&&v('address').length<5)e[k('address')]='Enter a complete address'});
 if(['bankName','branch','accNo','accType','accHolder'].some(k=>t(f[k]))){need('bankName','Select bank');need('accNo','Account number is required');need('accHolder','Account holder name is required')}
 if(t(f.accNo)&&!RX.acc.test(t(f.accNo)))e.accNo='Account number must be 6–20 digits';
 if(t(f.accHolder)&&!RX.person.test(t(f.accHolder)))e.accHolder='Letters only';
 if(t(f.branch)&&t(f.branch).length<2)e.branch='Enter a valid branch';
 need('penalty','Select Yes or No');
 if(f.penalty==='Yes'){need('caseNo','Case number is required');
  if(need('caseYear','Case year is required')&&(+f.caseYear<1950||+f.caseYear>new Date().getFullYear()))e.caseYear=`Year must be 1950–${new Date().getFullYear()}`;
  if(need('offence','Offence details are required')&&t(f.offence).length<10)e.offence='Please give at least 10 characters';
  if(need('penaltyAmt','Penalty amount is required')&&!(+f.penaltyAmt>=0))e.penaltyAmt='Enter a valid amount'}
 if(need('cName')&&!RX.person.test(t(f.cName)))e.cName='Letters only (2–80 characters)';
 need('cDesig','Designation is required');
 if(need('cMobile'))fmt('cMobile',RX.mobile,'Invalid mobile (e.g. 0771234567)');
 if(need('cEmail'))fmt('cEmail',RX.email,'Invalid email address');
 if(!f.agree)e.agree='You must accept the declaration';
 for(const [k,,,req] of DOCS){const l=files[k]||[];e['f_'+k]=!l.length?(req(f)?'This document is required':''):fileErr(l);if(!e['f_'+k])delete e['f_'+k]}
 const s=files.signature||[];if(!s.length)e.f_signature='Signature is required';else if(fileErr(s))e.f_signature=fileErr(s);
 return e}