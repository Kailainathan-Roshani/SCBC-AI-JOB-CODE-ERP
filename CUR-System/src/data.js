export const BT=['Sole Proprietorship','Partnership','Private Limited Company','Public Limited Company','Other'];
export const ACT=['Importer','Exporter','Importer & Exporter'];
export const OWN=['Owned','Leased','Sub-Leased'];
export const DESIG=['Proprietor','Partner','Director','Managing Director','Chairman','Secretary','Authorized Signatory'];
export const BANKS=['Bank of Ceylon','People\'s Bank','Commercial Bank','Hatton National Bank','Sampath Bank','Seylan Bank','NSB','DFCC Bank','Nations Trust Bank','Pan Asia Bank','Union Bank','Amana Bank','Cargills Bank','Other'];
export const ACCT=['Current','Savings','Other'];
export const STATUS=['Pending','In Progress','Completed','Approved','Rejected'];
export const BADGE={Pending:'warn','In Progress':'cyan',Completed:'gold',Approved:'ok',Rejected:'bad'};
export const DISTRICTS=['Ampara','Anuradhapura','Badulla','Batticaloa','Colombo','Galle','Gampaha','Hambantota','Jaffna','Kalutara','Kandy','Kegalle','Kilinochchi','Kurunegala','Mannar','Matale','Matara','Monaragala','Mullaitivu','Nuwara Eliya','Polonnaruwa','Puttalam','Ratnapura','Trincomalee','Vavuniya'];
// suggestions only (free text allowed) – extend as needed
export const DS={Trincomalee:['Trincomalee Town & Gravets','Kinniya','Muttur','Kantale','Seruvila','Thambalagamuwa','Kuchchaveli','Morawewa','Padavi Sri Pura','Gomarankadawala','Verugal'],
Colombo:['Colombo','Dehiwala','Homagama','Kaduwela','Kesbewa','Kolonnawa','Maharagama','Moratuwa','Padukka','Ratmalana','Sri Jayawardenapura Kotte','Thimbirigasyaya','Seethawaka'],
Gampaha:['Attanagalla','Biyagama','Divulapitiya','Dompe','Gampaha','Ja-Ela','Katana','Kelaniya','Mahara','Minuwangoda','Mirigama','Negombo','Wattala'],
Kandy:['Akurana','Doluwa','Gangawata Korale','Harispattuwa','Kundasale','Pathadumbara','Poojapitiya','Udunuwara','Yatinuwara']};
export const DOCS=[
['brc','Business Registration Certificate',0,f=>f.businessType&&f.businessType!=='Sole Proprietorship'],
['tinCert','TIN Certificate',0,()=>1],['vatCert','VAT Certificate',0,f=>f.vatRegistered==='Yes'],
['nicCopies','NIC / Passport Copies',1,()=>1],['gs1','GS Form 01',0,f=>f.businessType==='Sole Proprietorship'],
['gs2','GS Form 02',0,f=>f.businessType==='Sole Proprietorship'],['deed','Deed / Lease Agreement',0,f=>!!f.ownership],
['bill','Electricity Bill',0,()=>1],['photo','Passport Size Photograph',0,()=>1],['specimen','Specimen Signature',0,()=>1],
['other','Other Supporting Documents',1,()=>0]];
export const DOCLABEL={...Object.fromEntries(DOCS.map(d=>[d[0],d[1]])),signature:'Applicant Signature'};
