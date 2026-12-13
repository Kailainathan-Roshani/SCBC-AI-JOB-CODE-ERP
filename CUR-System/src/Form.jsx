import {useEffect,useMemo,useState} from 'react';
import {collection,doc,getDocs,query,serverTimestamp,setDoc,where} from 'firebase/firestore';
import {FiArrowLeft,FiArrowRight,FiAlertTriangle,FiBriefcase,FiCheckSquare,FiCreditCard,FiKey,FiMapPin,FiPlus,FiTrash2,FiUploadCloud,FiUsers} from 'react-icons/fi';
import {db,ready} from './firebase.js';
import {ACCT,ACT,BANKS,BT,DESIG,DISTRICTS,DOCS,DS,OWN} from './data.js';
import {validate} from './validators.js';

const readB64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(b)});
// PDFs stored as-is; images auto-compressed (max 1600px, JPEG 70%) before base64 chunking
async function toBase64(file){
 if(file.type==='application/pdf')return {b64:await readB64(file),type:file.type,name:file.name};
 const bmp=await createImageBitmap(file),sc=Math.min(1,1600/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
 c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.7));
 return {b64:await readB64(blob),type:'image/jpeg',name:file.name.replace(/\.\w+$/,'')+'.jpg'}}
const blankOwner={name:'',nationality:'Sri Lankan',nic:'',designation:'',contact:'',email:'',address:'',passport:''};
const init={name:'',businessType:'',activity:'',tin:'',vatRegistered:'',vat:'',brn:'',established:'',a1:'',a2:'',a3:'',a4:'',district:'',ds:'',gn:'',tel:'',mobile:'',email:'',website:'',ownership:'',deedNo:'',leaseNo:'',leaseExpiry:'',premisesAddress:'',bankName:'',branch:'',accNo:'',accType:'',accHolder:'',penalty:'',caseNo:'',caseYear:'',offence:'',penaltyAmt:'',cName:'',cDesig:'',cMobile:'',cEmail:'',agree:false};
const clean=(v,c)=>c==='phone'?v.replace(/[^\d+]/g,'').slice(0,12):c==='digits'?v.replace(/\D/g,''):c==='tin'?v.replace(/\D/g,'').slice(0,12):v;
const STEPS=['Basic Information','Business Address','Premises','Owners / Directors','Bank Details','Previous Offences','Document Upload','Declaration','Review & Submit'];
const SK={1:['name','businessType','activity','tin','vatRegistered','vat','brn','established'],2:['a1','a2','a3','a4','district','ds','gn','tel','mobile','email','website'],3:['ownership','deedNo','leaseNo','leaseExpiry','premisesAddress'],5:['bankName','branch','accNo','accType','accHolder'],6:['penalty','caseNo','caseYear','offence','penaltyAmt'],8:['cName','cDesig','cMobile','cEmail','agree','f_signature']};
const stepOf=k=>/^o\d/.test(k)?4:k.startsWith('f_')&&k!=='f_signature'?7:+Object.keys(SK).find(x=>SK[x].includes(k))||0;
const genNo=()=>`CUR-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.floor(Math.random()*90+10)}`;
const today=new Date().toISOString().slice(0,10);

function Field({label,req,clean:_c,type='text',opts,value,onChange,onBlur,error,hint,wide,rows,...rest}){
 const p={value,onChange,onBlur,...rest};
 const c=type==='select'?<select {...p}><option value="">Select…</option>{opts.map(o=><option key={o}>{o}</option>)}</select>
  :type==='textarea'?<textarea rows={rows||3} {...p}/>:<input type={type} {...p}/>;
 return <div className={`field${error?' has-error':''}${wide?' span2':''}`}><label>{label}{req&&<b className="req"> *</b>}</label>{hint&&<span className="hint">{hint}</span>}{c}{error&&<p className="err">{error}</p>}</div>}

function Upload({label,multiple,req,files,onPick,error,kk}){
 return <div className="upload-card" style={error?{borderColor:'var(--bad)'}:null}><div className="upload-icon"><FiUploadCloud/></div>
 <div><strong>{label}{req&&<b className="req"> *</b>}</strong><small>{files?.length?files.map(x=>x.name).join(', '):'PDF (max 3 MB), JPG, JPEG, PNG'}</small>{error&&<small className="err">{error}</small>}</div>
 <label className="btn btn-sm">Choose<input type="file" hidden multiple={multiple} accept=".pdf,.jpg,.jpeg,.png" onChange={e=>onPick([...e.target.files])}/></label></div>}

export default function Form({toast,enabled,step,setStep,onDone}){
 const [appNo,setAppNo]=useState(genNo),[reached,setReached]=useState(1);
 useEffect(()=>{if(step>0)setReached(r=>Math.max(r,step))},[step]);
 const [f,setF]=useState(init),[owners,setOwners]=useState([{...blankOwner}]),[files,setFiles]=useState({});
 const [touched,setTouched]=useState({}),[busy,setBusy]=useState(false),[n,setN]=useState(0);
 const errs=useMemo(()=>validate(f,owners,files),[f,owners,files]);
 const mark=k=>setTouched(t=>({...t,[k]:1})),show=k=>touched[k]&&errs[k];
 const fld=(k,label,o={})=>({label,error:show(k),value:f[k],onBlur:()=>mark(k),onChange:e=>setF(s=>({...s,[k]:clean(e.target.value,o.clean)})),...o});
 const ofld=(i,k,label,o={})=>{const key=`o${i}_${k}`;return {label,error:show(key),value:owners[i][k],onBlur:()=>mark(key),
  onChange:e=>setOwners(l=>l.map((x,j)=>j===i?{...x,[k]:clean(e.target.value,o.clean)}:x)),...o}};
 const pick=(k,list)=>{setFiles(s=>({...s,[k]:list}));mark('f_'+k)};
 const reset=()=>{setF(init);setOwners([{...blankOwner}]);setFiles({});setTouched({});setN(x=>x+1);setAppNo(genNo());setReached(1);setStep(1)};

 async function submit(){
  if(busy)return;
  const all={};Object.keys(errs).forEach(k=>all[k]=1);setTouched(all);
  const first=Object.keys(errs)[0];
  if(first){toast('Please correct the highlighted fields.','error');setStep(stepOf(first)||1);
   setTimeout(()=>document.querySelector('.has-error,.upload-card[style*="248"]')?.scrollIntoView({behavior:'smooth',block:'center'}),200);return}
  if(!enabled){toast('Firebase is not configured – see README.','error');return}
  setBusy(true);
  try{
   await ready;
   const dup=await getDocs(query(collection(db,'cur_applications'),where('tin','==',f.tin.trim())));
   if(dup.docs.some(d=>d.data().status!=='Rejected'))throw new Error('An application with this TIN already exists.');
   const no=appNo;
   const documents={};
   for(const [k,list] of Object.entries(files)){documents[k]=[];
    for(let idx=0;idx<list.length;idx++){const {b64,type,name}=await toBase64(list[idx]),fid=`${k}${idx}`,parts=b64.match(/[\s\S]{1,700000}/g)||[];
     for(let i=0;i<parts.length;i++)await setDoc(doc(db,'cur_applications',no,'files',`${fid}_${i}`),{fid,name,type,i,n:parts.length,data:parts[i]});
     documents[k].push({name,type,fid,n:parts.length})}}
   const now=new Date().toISOString(),t=v=>String(v).trim();
   await setDoc(doc(db,'cur_applications',no),{
    applicationNo:no,status:'Pending',submittedDate:now,createdAt:serverTimestamp(),remarks:'',
    statusHistory:[{status:'Pending',remarks:'Application submitted',at:now}],
    businessName:t(f.name),applicantName:t(owners[0].name),tin:t(f.tin),vat:t(f.vat),registrationType:f.activity,
    basic:{businessType:f.businessType,vatRegistered:f.vatRegistered,brn:t(f.brn),established:f.established},
    address:{line1:t(f.a1),line2:t(f.a2),line3:t(f.a3),line4:t(f.a4),district:f.district,ds:t(f.ds),gn:t(f.gn),tel:f.tel,mobile:f.mobile,email:t(f.email),website:t(f.website)},
    premises:{ownership:f.ownership,deedNo:t(f.deedNo),leaseNo:t(f.leaseNo),leaseExpiry:f.leaseExpiry,address:t(f.premisesAddress)},
    owners:owners.map(o=>({...o,name:t(o.name)})),
    bank:{bankName:f.bankName,branch:t(f.branch),accNo:f.accNo,accType:f.accType,accHolder:t(f.accHolder)},
    offences:{penalty:f.penalty,caseNo:t(f.caseNo),caseYear:f.caseYear,details:t(f.offence),amount:f.penaltyAmt},
    declaration:{contactName:t(f.cName),designation:t(f.cDesig),mobile:f.cMobile,email:t(f.cEmail),agreed:true},
    documents});
   toast('Application Submitted Successfully!');reset();onDone();
  }catch(err){toast(err.message||'Submission failed','error')}
  setBusy(false)}

 const vat=f.vatRegistered==='Yes',co=f.businessType&&f.businessType!=='Sole Proprietorship',lease=f.ownership&&f.ownership!=='Owned';
 const H=({icon:I,children})=><h2><I/>{children}</h2>;
 const errOf=i=>Object.keys(errs).filter(k=>stepOf(k)===i);
 const next=()=>{const bad=errOf(step);
  if(bad.length){setTouched(t=>{const c={...t};bad.forEach(k=>c[k]=1);return c});toast('Please correct the highlighted fields.','error');
   setTimeout(()=>document.querySelector('.has-error,.upload-card[style*="248"]')?.scrollIntoView({behavior:'smooth',block:'center'}),50);return}
  setStep(step+1)};
 return <div key={n} className="wizard" hidden={step===0}>
 <div className="page-heading"><div><span className="eyebrow">Customs Registration</span><h1>Customs Registration</h1><p>Reference: {appNo}</p></div><span className="badge muted">pending</span></div>
 <div className="row step-scroll">{STEPS.map((l,i)=><button type="button" key={l} className={`step-chip${step===i+1?' active':reached>i+1&&!errOf(i+1).length?' done':''}`} onClick={()=>setStep(i+1)}>{i+1}. {l}</button>)}</div>
 <div id="basic" hidden={step!==1} className="glass form-shell sec"><H icon={FiBriefcase}>A. Basic Information</H><div className="form-grid">
  <div className="field"><label>Application Number</label><input disabled value={appNo}/></div>
  <Field {...fld('name','Business / Individual Name',{req:1,maxLength:100})}/>
  <Field {...fld('businessType','Business Type',{type:'select',opts:BT,req:1})}/>
  <Field {...fld('activity','Principal Activity',{type:'select',opts:ACT,req:1})}/>
  <Field {...fld('tin','TIN Number',{req:1,clean:'tin',inputMode:'numeric',hint:'9–12 digits',placeholder:'123456789'})}/>
  <Field {...fld('vatRegistered','VAT Registered?',{type:'select',opts:['Yes','No'],req:1})}/>
  {vat&&<Field {...fld('vat','VAT Number',{req:1,placeholder:'123456789-7000',maxLength:14})}/>}
  <Field {...fld('brn','Business Registration Number',{req:co,maxLength:20,placeholder:'PV 12345'})}/>
  <Field {...fld('established','Date of Establishment',{type:'date',max:today})}/>
 </div></div>

 <div id="address" hidden={step!==2} className="glass form-shell sec"><H icon={FiMapPin}>B. Business Address Details</H><div className="form-grid">
  <Field {...fld('a1','Address Line 1',{req:1,maxLength:100})}/><Field {...fld('a2','Address Line 2',{maxLength:100})}/>
  <Field {...fld('a3','Address Line 3',{maxLength:100})}/><Field {...fld('a4','Address Line 4',{maxLength:100})}/>
  <Field {...fld('district','District',{type:'select',opts:DISTRICTS,req:1})}/>
  <Field {...fld('ds','Divisional Secretariat',{req:1,list:'dslist',maxLength:60})}/>
  <datalist id="dslist">{(DS[f.district]||[]).map(x=><option key={x} value={x}/>)}</datalist>
  <Field {...fld('gn','Grama Niladhari Division',{req:1,maxLength:60})}/>
  <Field {...fld('tel','Telephone Number',{type:'tel',clean:'phone',placeholder:'0262221234'})}/>
  <Field {...fld('mobile','Mobile Number',{type:'tel',clean:'phone',req:1,placeholder:'0771234567'})}/>
  <Field {...fld('email','Email Address',{type:'email',req:1})}/>
  <Field {...fld('website','Website',{type:'url',placeholder:'https://example.com'})}/>
 </div></div>

 <div id="premises" hidden={step!==3} className="glass form-shell sec"><H icon={FiKey}>C. Business Premises Details</H><div className="form-grid">
  <Field {...fld('ownership','Premises Ownership Type',{type:'select',opts:OWN,req:1})}/>
  {f.ownership==='Owned'&&<Field {...fld('deedNo','Deed Number',{req:1,maxLength:30})}/>}
  {lease&&<><Field {...fld('leaseNo','Lease Agreement Number',{req:1,maxLength:30})}/>
   <Field {...fld('leaseExpiry','Lease Expiry Date',{type:'date',req:1,min:today})}/></>}
  <Field {...fld('premisesAddress','Premises Address',{type:'textarea',req:1,wide:1})}/>
 </div></div>

 <div id="owners" hidden={step!==4} className="glass form-shell sec"><H icon={FiUsers}>D. Owner / Director Information</H>
  {owners.map((o,i)=><div className="expense-card" key={i}><div className="row between"><strong>Owner / Director {i+1}</strong>
   {owners.length>1&&<button type="button" className="icon-btn danger" title="Remove" onClick={()=>setOwners(l=>l.filter((_,j)=>j!==i))}><FiTrash2/></button>}</div>
   <div className="form-grid">
   <Field {...ofld(i,'name','Owner / Director Name',{req:1,maxLength:80})}/>
   <Field {...ofld(i,'nationality','Nationality',{type:'select',opts:['Sri Lankan','Foreign'],req:1})}/>
   <Field {...ofld(i,'nic','NIC Number',{req:o.nationality==='Sri Lankan',maxLength:12,placeholder:'123456789V / 199012345678'})}/>
   <Field {...ofld(i,'passport','Passport Number',{req:o.nationality==='Foreign',maxLength:8,placeholder:'N1234567'})}/>
   <Field {...ofld(i,'designation','Designation',{type:'select',opts:DESIG,req:1})}/>
   <Field {...ofld(i,'contact','Contact Number',{type:'tel',clean:'phone',req:1,placeholder:'0771234567'})}/>
   <Field {...ofld(i,'email','Email Address',{type:'email'})}/>
   <Field {...ofld(i,'address','Residential Address',{type:'textarea',req:1,rows:2})}/>
  </div></div>)}
  <button type="button" className="btn btn-sm" onClick={()=>setOwners(l=>[...l,{...blankOwner}])}><FiPlus/> Add Owner / Director</button></div>

 <div id="bank" hidden={step!==5} className="glass form-shell sec"><H icon={FiCreditCard}>E. Bank Account Details</H><div className="form-grid">
  <Field {...fld('bankName','Bank Name',{type:'select',opts:BANKS})}/><Field {...fld('branch','Branch Name',{maxLength:60})}/>
  <Field {...fld('accNo','Account Number',{clean:'digits',inputMode:'numeric',maxLength:20})}/>
  <Field {...fld('accType','Account Type',{type:'select',opts:ACCT})}/>
  <Field {...fld('accHolder','Account Holder Name',{maxLength:80})}/>
 </div></div>

 <div id="offences" hidden={step!==6} className="glass form-shell sec"><H icon={FiAlertTriangle}>F. Previous Customs Offences</H><div className="form-grid">
  <Field {...fld('penalty','Previous Customs Penalty',{type:'select',opts:['Yes','No'],req:1})}/>
  {f.penalty==='Yes'&&<><Field {...fld('caseNo','Case Number',{req:1,maxLength:30})}/>
   <Field {...fld('caseYear','Case Year',{req:1,clean:'digits',inputMode:'numeric',maxLength:4,placeholder:'2020'})}/>
   <Field {...fld('penaltyAmt','Penalty Amount (LKR)',{type:'number',min:0,step:'0.01',req:1})}/>
   <Field {...fld('offence','Offence Details',{type:'textarea',req:1,wide:1,maxLength:1000})}/></>}
 </div></div>

 <div id="documents" hidden={step!==7} className="glass form-shell sec"><H icon={FiUploadCloud}>G. Document Upload</H><div className="document-grid">
  {DOCS.map(([k,l,m,r])=><Upload key={k} label={l} multiple={!!m} req={r(f)} files={files[k]} error={show('f_'+k)} onPick={x=>pick(k,x)}/>)}
 </div></div>

 <div id="declaration" hidden={step!==8} className="glass form-shell sec"><H icon={FiCheckSquare}>H. Declaration Information</H><div className="form-grid">
  <Field {...fld('cName','Contact Person Name',{req:1,maxLength:80})}/><Field {...fld('cDesig','Designation',{req:1,maxLength:60})}/>
  <Field {...fld('cMobile','Mobile Number',{type:'tel',clean:'phone',req:1,placeholder:'0771234567'})}/>
  <Field {...fld('cEmail','Email Address',{type:'email',req:1})}/>
  <div className="span2"><Upload label="Applicant Signature" req files={files.signature} error={show('f_signature')} onPick={x=>pick('signature',x)}/></div>
  <div className={`field span2${show('agree')?' has-error':''}`}><label className="check"><input type="checkbox" checked={f.agree} onChange={e=>{setF(s=>({...s,agree:e.target.checked}));mark('agree')}}/>
   I declare that the information and documents provided are true and correct. <b className="req">*</b></label>{show('agree')&&<p className="err">{errs.agree}</p>}</div>
 </div>
 </div>
 <div id="review" hidden={step!==9} className="glass form-shell sec"><H icon={FiCheckSquare}>Review &amp; Submit</H>
  <div className="report-block"><h2>Application Summary</h2><div className="report-grid">{[['Application Number',appNo],['Business Name',f.name],['Registration Type',f.activity],['TIN Number',f.tin],['Owner / Director',owners[0].name],['Mobile',f.mobile],['Email',f.email],['Documents Uploaded',Object.values(files).flat().length]].map(([k,v])=><div key={k}><small>{k}</small><p>{v||'—'}</p></div>)}</div></div>
  <div className="report-block"><h2>Section Check</h2>{STEPS.slice(0,8).map((l,i)=>{const c=errOf(i+1).length;return <div className="row between" key={l} style={{padding:'.35rem 0'}}><span>{i+1}. {l}</span>{c?<button type="button" className="badge bad" onClick={()=>setStep(i+1)}>{c} to fix</button>:<span className="badge ok">Complete</span>}</div>})}</div>
 </div>
 <div className="form-actions"><button type="button" className="btn" disabled={step<=1||busy} onClick={()=>setStep(step-1)}><FiArrowLeft/> Previous</button>
  <div className="row"><button type="button" className="btn" onClick={reset} disabled={busy}>Reset Form</button>
  {step<9?<button type="button" className="btn btn-gold" onClick={next}>Next <FiArrowRight/></button>
  :<button type="button" className="btn btn-gold" onClick={submit} disabled={busy}>{busy?'Submitting…':'Submit Application'}</button>}</div></div>
 </div>}