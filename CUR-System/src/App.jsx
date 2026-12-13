import {useEffect,useMemo,useState} from 'react';
import {collection,doc,getDoc,onSnapshot,orderBy,query,serverTimestamp,updateDoc} from 'firebase/firestore';
import {FiAlertTriangle,FiBriefcase,FiCheckCircle,FiCheckSquare,FiClock,FiCreditCard,FiEye,FiFileText,FiHome,FiKey,FiList,FiLoader,FiMapPin,FiMenu,FiPlus,FiSearch,FiThumbsUp,FiUploadCloud,FiUsers,FiX,FiXCircle} from 'react-icons/fi';
import {configured,db,ready} from './firebase.js';
import {BADGE,DOCLABEL,STATUS} from './data.js';
import Form from './Form.jsx';

const NAV=[['Dashboard',FiHome],['Basic Information',FiBriefcase],['Business Address',FiMapPin],['Premises',FiKey],['Owners / Directors',FiUsers],['Bank Details',FiCreditCard],['Previous Offences',FiAlertTriangle],['Document Upload',FiUploadCloud],['Declaration',FiCheckSquare],['Review & Submit',FiCheckCircle]];
const CARDS=[['Total Applications',FiFileText,'gold'],['Pending',FiClock,'amber'],['In Progress',FiLoader,'cyan'],['Completed',FiCheckCircle,'green'],['Approved',FiThumbsUp,'green'],['Rejected',FiXCircle,'red']];
const fmt=d=>d?new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'—';
const KV=({k,v})=><div><small>{k}</small><p>{v||'—'}</p></div>;

function Details({a,onClose,onUpdate,onOpen}){
 const [st,setSt]=useState(a.status),[rm,setRm]=useState(a.remarks||''),[bz,setBz]=useState(false);
 const B=a.basic||{},A=a.address||{},P=a.premises||{},K=a.bank||{},O=a.offences||{},D=a.declaration||{};
 const blocks=[['Basic Information',[['Application Number',a.applicationNo],['Business / Individual Name',a.businessName],['Business Type',B.businessType],['Principal Activity',a.registrationType],['TIN Number',a.tin],['VAT Number',a.vat],['Business Reg. No.',B.brn],['Established',fmt(B.established)]]],
 ['Business Address Details',[['Address',[A.line1,A.line2,A.line3,A.line4].filter(Boolean).join(', ')],['District',A.district],['Divisional Secretariat',A.ds],['GN Division',A.gn],['Telephone',A.tel],['Mobile',A.mobile],['Email',A.email],['Website',A.website]]],
 ['Business Premises Details',[['Ownership',P.ownership],['Deed Number',P.deedNo],['Lease Number',P.leaseNo],['Lease Expiry',fmt(P.leaseExpiry)],['Premises Address',P.address]]],
 ['Bank Account Details',[['Bank',K.bankName],['Branch',K.branch],['Account Number',K.accNo],['Account Type',K.accType],['Account Holder',K.accHolder]]],
 ['Previous Customs Offences',[['Previous Penalty',O.penalty],['Case Number',O.caseNo],['Case Year',O.caseYear],['Penalty Amount (LKR)',O.amount],['Offence Details',O.details]]],
 ['Declaration Information',[['Contact Person',D.contactName],['Designation',D.designation],['Mobile',D.mobile],['Email',D.email],['Declaration Accepted',D.agreed?'Yes':'No']]]];
 return <div className="modal-bg" onClick={onClose}><div className="glass modal" onClick={e=>e.stopPropagation()}>
  <div className="row between"><div><span className="eyebrow">Application Details</span><h2>{a.applicationNo}</h2></div>
   <div className="row"><span className={`badge ${BADGE[a.status]}`}>{a.status}</span><button className="icon-btn" onClick={onClose}><FiX/></button></div></div>
  <small>Submitted {fmt(a.submittedDate)}</small>
  {blocks.slice(0,3).map(([t,r])=><div className="report-block" key={t}><h2>{t}</h2><div className="report-grid">{r.map(([k,v])=><KV key={k} k={k} v={v}/>)}</div></div>)}
  <div className="report-block"><h2>Owner / Director Information</h2>{(a.owners||[]).map((o,i)=><div className="report-grid" key={i} style={{marginBottom:'.8rem'}}>
   <KV k="Name" v={o.name}/><KV k="Designation" v={o.designation}/><KV k="Nationality" v={o.nationality}/><KV k="NIC" v={o.nic}/><KV k="Passport" v={o.passport}/><KV k="Contact" v={o.contact}/><KV k="Email" v={o.email}/><KV k="Residential Address" v={o.address}/></div>)}</div>
  {blocks.slice(3).map(([t,r])=><div className="report-block" key={t}><h2>{t}</h2><div className="report-grid">{r.map(([k,v])=><KV key={k} k={k} v={v}/>)}</div></div>)}
  <div className="report-block"><h2>Uploaded Documents</h2>{Object.entries(a.documents||{}).map(([k,l])=><div key={k}><small>{DOCLABEL[k]||k}</small><p>{l.map(x=><a key={x.fid} className="doc-link" href="#" onClick={e=>{e.preventDefault();onOpen(a,x)}}>{x.name}</a>)}</p></div>)}</div>
  <div className="report-block"><h2>Application Status &amp; Employee Remarks</h2>
   <div className="form-grid"><div className="field"><label>Status</label><select value={st} onChange={e=>setSt(e.target.value)}>{STATUS.map(s=><option key={s}>{s}</option>)}</select></div>
   <div className="field"><label>Employee Remarks</label><textarea rows={2} maxLength={500} value={rm} onChange={e=>setRm(e.target.value)}/></div></div>
   <button className="btn btn-green" disabled={bz||(st===a.status&&rm===(a.remarks||''))} onClick={async()=>{setBz(true);await onUpdate(a,st,rm.trim());setBz(false)}}>Update Status</button></div>
  <div className="report-block"><h2>Status Update History</h2><ul className="timeline">{[...(a.statusHistory||[])].reverse().map((h,i)=><li key={i}><strong>{h.status}</strong> <small>{new Date(h.at).toLocaleString('en-GB')}</small><p style={{margin:0}}>{h.remarks}</p></li>)}</ul></div>
 </div></div>}

export default function App(){
 const [apps,setApps]=useState([]),[q,setQ]=useState(''),[fs,setFs]=useState('All'),[sel,setSel]=useState(null),[toasts,setToasts]=useState([]);
 const [view,setView]=useState(0),[open,setOpen]=useState(false),[online,setOnline]=useState(navigator.onLine);
 const toast=(m,t='success')=>{const id=Math.random();setToasts(x=>[...x,{id,m,t}]);setTimeout(()=>setToasts(x=>x.filter(y=>y.id!==id)),5000)};
 useEffect(()=>{let un;if(configured)ready.then(()=>{un=onSnapshot(query(collection(db,'cur_applications'),orderBy('createdAt','desc')),s=>setApps(s.docs.map(d=>({id:d.id,...d.data()}))),e=>toast('Could not load applications: '+e.message,'error'))});return()=>un&&un()},[]);
 useEffect(()=>{const on=()=>setOnline(true),off=()=>setOnline(false);addEventListener('online',on);addEventListener('offline',off);
  return()=>{removeEventListener('online',on);removeEventListener('offline',off)}},[]);
 useEffect(()=>{window.scrollTo({top:0,behavior:'smooth'})},[view]);
 const go=i=>{setView(i);setOpen(false)};
 const count=i=>i===0?apps.length:apps.filter(a=>a.status===STATUS[i-1]).length;
 const list=useMemo(()=>{const s=q.toLowerCase().trim();return apps.filter(a=>(fs==='All'||a.status===fs)&&(!s||[a.applicationNo,a.businessName,a.applicantName,a.tin,a.vat].some(v=>(v||'').toLowerCase().includes(s))))},[apps,q,fs]);
 async function update(a,status,remarks){try{
  const h=[...(a.statusHistory||[]),{status,remarks:remarks||'Status updated',at:new Date().toISOString()}];
  await updateDoc(doc(db,'cur_applications',a.id),{status,remarks,statusHistory:h,updatedAt:serverTimestamp()});
  setSel({...a,status,remarks,statusHistory:h});toast('Status updated')}catch(e){toast(e.message,'error')}}
 async function openFile(a,x){const w=window.open('','_blank');try{const parts=[];
  for(let i=0;i<x.n;i++){const s=await getDoc(doc(db,'cur_applications',a.id,'files',`${x.fid}_${i}`));parts.push(s.data().data)}
  const u8=Uint8Array.from(atob(parts.join('')),c=>c.charCodeAt(0));w.location.href=URL.createObjectURL(new Blob([u8],{type:x.type}))}catch(e){w&&w.close();toast('Could not open file: '+e.message,'error')}}
 const cur=sel&&apps.find(a=>a.id===sel.id)||sel;
 return <div className="app-frame">
  <div className="flash-wrap">{toasts.map(t=><div key={t.id} className={`flash ${t.t}`}><span>{t.m}</span><button onClick={()=>setToasts(x=>x.filter(y=>y.id!==t.id))}>×</button></div>)}</div>
  <header className="topbar"><div className="container"><div className="brand"><div className="brand-mark">C</div><div className="brand-text"><strong>CUR</strong><small>Customs Registration System</small></div></div>
   
   <button className="menu-btn" onClick={()=>setOpen(!open)}><FiMenu/></button></div></header>
  <div className="portal">
   <aside className={`sidebar${open?' open':''}`}><div className="side-title">Registration Sections</div>
    {NAV.map(([l,I],i)=><a key={l} href="#" className={view===i?'active':''} onClick={e=>{e.preventDefault();go(i)}}><span><I/>{l}</span></a>)}
    </aside>
   <main className="main">
    {!configured&&<div className="notice setup-notice">Firebase is not configured. Copy <b>.env.example</b> to <b>.env</b> and add your Firebase keys (see README).</div>}
    <div id="dashboard" hidden={view!==0} className="sec"><div className="page-heading"><div><span className="eyebrow">Customs Registration</span><h1>CUR Dashboard</h1><p>Register importers &amp; exporters and track every application.</p></div>
     <button className="btn btn-gold" onClick={()=>go(1)}><FiPlus/> New Application</button></div>
     <div className="stats-grid six">{CARDS.map(([l,I,c],i)=><div className="glass stat-card" key={l}><div className={`stat-icon ${c}`}><I/></div><div><small className="muted">{l}</small><div className="stat">{count(i)}</div></div></div>)}</div></div>
    <Form toast={toast} enabled={configured} step={view} setStep={setView} onDone={()=>setView(0)}/>
    <div id="applications" hidden={view!==0} className="glass panel-card sec"><div className="panel-heading"><div><h2>Submitted Applications</h2><p className="muted">Live from Firestore · {list.length} shown</p></div></div>
     <div className="toolbar"><div className="searchbar"><FiSearch/><input placeholder="Search application no, business, applicant, TIN, VAT…" value={q} onChange={e=>setQ(e.target.value)}/></div>
      <select value={fs} onChange={e=>setFs(e.target.value)}><option>All</option>{STATUS.map(s=><option key={s}>{s}</option>)}</select></div>
     {list.length?<div className="table-wrap"><table><thead><tr><th>Application No</th><th>Business Name</th><th>Applicant</th><th>TIN</th><th>VAT</th><th>Type</th><th>Submitted</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>{list.map(a=><tr key={a.id}><td><strong>{a.applicationNo}</strong></td><td>{a.businessName}</td><td>{a.applicantName}</td><td>{a.tin}</td><td>{a.vat||'—'}</td><td>{a.registrationType}</td><td>{fmt(a.submittedDate)}</td>
       <td><span className={`badge ${BADGE[a.status]}`}>{a.status}</span></td><td><button className="icon-btn" title="View Details" onClick={()=>setSel(a)}><FiEye/></button></td></tr>)}</tbody></table></div>
     :<div className="empty-state"><div className="empty-icon"><FiFileText/></div><h3>No applications found</h3><p className="muted">Submitted applications will appear here.</p></div>}
    </div>
   </main></div>
  <footer className="footer"><div className="container"><strong>CUR – Customs Registration System</strong> </div></footer>
  {cur&&<Details a={cur} onClose={()=>setSel(null)} onUpdate={update} onOpen={openFile}/>}
 </div>}