import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, addDoc, getDocs, query, where, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

const $=id=>document.getElementById(id);
const branches=[
 {id:"salam",name:"السلام",shifts:[["10:00","17:00"],["17:00","01:00"]]},
 {id:"tar3a",name:"الترعة",shifts:[["10:00","18:00"],["18:00","02:00"]]},
 {id:"suez",name:"قناة السويس",shifts:[["10:00","17:00"],["17:00","01:00"]]}
];
let app,auth,db,storage,user,profile,employees=[],attendance=[],requests=[];
function showError(el,msg){$(el).textContent=msg}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function init(){
 if(!firebaseConfig || !firebaseConfig.apiKey || firebaseConfig.apiKey==="PASTE_API_KEY_HERE") throw new Error("لم تتم إضافة إعدادات Firebase الجديدة في firebase-config.js");
 app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);storage=getStorage(app);
 onAuthStateChanged(auth,async u=>{user=u;if(!u){$("appView").classList.add("hidden");$("loginView").classList.remove("hidden");return}
  try{const s=await getDoc(doc(db,"users",u.uid));if(!s.exists())throw new Error("حسابك مسجل، لكن لم تُمنح له صلاحية في Firestore. اطلب من مسؤول النظام إضافة سجل users باستخدام UID الخاص بك.");
  profile=s.data();$("loginView").classList.add("hidden");$("appView").classList.remove("hidden");$("headUser").textContent=u.email||"";$("roleLine").textContent=`${profile.name||u.email} — ${roleName(profile.role)}`;$("branchBadge").textContent=branchName(profile.branchId)||"كل الفروع";setupSelects();await refresh();
  }catch(e){await signOut(auth);$("loginView").classList.remove("hidden");showError("loginError",e.message)}
 });
}
function roleName(r){return ({admin:"مدير عام",branch_manager:"مدير فرع",employee:"موظف"})[r]||"مستخدم"}
function branchName(id){return branches.find(b=>b.id===id)?.name||""}
function canManage(){return ["admin","branch_manager"].includes(profile?.role)}
function setupSelects(){["attBranch","empBranch"].forEach(id=>$(id).innerHTML=branches.map(b=>`<option value="${b.id}">${b.name}</option>`).join(""));if(profile.role==="branch_manager"&&profile.branchId){$("attBranch").value=profile.branchId;$("attBranch").disabled=true;$("empBranch").value=profile.branchId;$("empBranch").disabled=true}}
async function refresh(){await Promise.all([loadEmployees(),loadAttendance(),loadRequests()]);$("mEmployees").textContent=employees.length;$("mPresent").textContent=attendance.filter(a=>a.type==="in"&&sameDay(a.createdAt)).length;$("mRequests").textContent=requests.filter(r=>r.status==="pending").length;renderEmployees();renderAttendance();renderRequests();renderBranches()}
function sameDay(ts){if(!ts?.toDate)return false;return ts.toDate().toDateString()===new Date().toDateString()}
async function loadEmployees(){let qy=collection(db,"users");if(profile.role==="branch_manager")qy=query(qy,where("branchId","==",profile.branchId));const s=await getDocs(qy);employees=s.docs.map(d=>({id:d.id,...d.data()}))}
async function loadAttendance(){let qy=query(collection(db,"attendance"),orderBy("createdAt","desc"),limit(100));const s=await getDocs(qy);attendance=s.docs.map(d=>({id:d.id,...d.data()}));if(profile.role==="employee")attendance=attendance.filter(a=>a.uid===user.uid);if(profile.role==="branch_manager")attendance=attendance.filter(a=>a.branchId===profile.branchId)}
async function loadRequests(){let qy=query(collection(db,"requests"),orderBy("createdAt","desc"),limit(100));const s=await getDocs(qy);requests=s.docs.map(d=>({id:d.id,...d.data()}));if(profile.role==="employee")requests=requests.filter(r=>r.uid===user.uid);if(profile.role==="branch_manager")requests=requests.filter(r=>r.branchId===profile.branchId)}
function renderEmployees(){$("employeeRows").innerHTML=employees.map(e=>`<tr><td>${esc(e.name)}</td><td dir="ltr">${esc(e.email)}</td><td>${esc(branchName(e.branchId))}</td><td>${esc(roleName(e.role))}</td></tr>`).join("")||'<tr><td colspan="4" class="empty">لا يوجد موظفون مسجلون.</td></tr>'}
function renderAttendance(){$("attendanceRows").innerHTML=attendance.slice(0,30).map(a=>`<tr><td>${esc(a.name||a.email||"موظف")}</td><td>${esc(branchName(a.branchId))}</td><td>${a.type==="in"?"حضور":"انصراف"}</td><td>${a.createdAt?.toDate?a.createdAt.toDate().toLocaleString("ar-EG"):"—"}</td></tr>`).join("")||'<tr><td colspan="4" class="empty">لا توجد حركات حتى الآن.</td></tr>'}
function renderRequests(){$("requestRows").innerHTML=requests.map(r=>`<div class="card"><b>${esc(r.type)}</b> — ${esc(r.date||"")} <span class="pill ${r.status==="pending"?"pending":r.status==="rejected"?"bad":""}">${r.status==="pending"?"قيد المراجعة":r.status==="approved"?"مقبول":"مرفوض"}</span><p>${esc(r.note||"")}</p><small>${esc(r.name||r.email||"")}</small>${canManage()&&r.status==="pending"?`<div class="actions"><button data-approve="${r.id}">اعتماد</button><button class="danger" data-reject="${r.id}">رفض</button></div>`:""}</div>`).join("")||"لا توجد طلبات."}
function renderBranches(){$("branchCards").innerHTML=branches.map(b=>`<div class="card"><b>فرع ${b.name}</b><p>الشيفت الأول: ${b.shifts[0][0]} إلى ${b.shifts[0][1]}</p><p>الشيفت الثاني: ${b.shifts[1][0]} إلى ${b.shifts[1][1]}</p></div>`).join("")}
document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll("main section").forEach(s=>s.classList.add("hidden"));$("page-"+b.dataset.page).classList.remove("hidden");$("pageTitle").textContent=b.textContent});
$("loginBtn").onclick=async()=>{showError("loginError","");try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value)}catch(e){showError("loginError",`تعذر تسجيل الدخول: ${e.code||e.message}`)}};
$("logoutBtn").onclick=()=>signOut(auth);
$("attBtn").onclick=async()=>{try{const branchId=$("attBranch").value;if(profile.role==="employee"&&profile.branchId&&branchId!==profile.branchId)throw new Error("لا يمكنك التسجيل في فرع آخر");await addDoc(collection(db,"attendance"),{uid:user.uid,email:user.email,name:profile.name||"",branchId,type:$("attType").value,createdAt:serverTimestamp()});$("attMsg").textContent="تم إرسال حركة الحضور بنجاح.";await refresh()}catch(e){$("attMsg").textContent=e.message}};
$("faceBtn").onclick=()=>$("faceInput").click();
$("faceInput").onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{const path=`face-enrollment/${user.uid}/${Date.now()}-${f.name}`;await uploadBytes(ref(storage,path),f);await addDoc(collection(db,"faceApprovals"),{uid:user.uid,email:user.email,path,status:"pending",createdAt:serverTimestamp()});$("attMsg").textContent="تم رفع الصورة وإرسالها للمدير للمراجعة. هذه خطوة اعتماد صورة وليست مطابقة وجه آلية."}catch(err){$("attMsg").textContent=err.message}};
$("addEmpBtn").onclick=async()=>{try{if(!canManage())throw new Error("ليست لديك صلاحية إدارة الموظفين");const branchId=$("empBranch").value;if(profile.role==="branch_manager"&&branchId!==profile.branchId)throw new Error("يمكنك إدارة موظفي فرعك فقط");await addDoc(collection(db,"employeeInvites"),{name:$("empName").value.trim(),email:$("empEmail").value.trim().toLowerCase(),branchId,role:$("empRole").value,createdBy:user.uid,createdAt:serverTimestamp(),status:"pending"});alert("تم حفظ طلب إضافة الموظف. يجب إنشاء حساب Authentication وربطه بواسطة مسؤول موثوق.");$("empName").value="";$("empEmail").value=""}catch(e){alert(e.message)}};
$("sendReqBtn").onclick=async()=>{try{await addDoc(collection(db,"requests"),{uid:user.uid,email:user.email,name:profile.name||"",branchId:profile.branchId||$("attBranch").value,type:$("reqType").value,date:$("reqDate").value,note:$("reqNote").value,status:"pending",createdAt:serverTimestamp()});$("reqNote").value="";await refresh()}catch(e){alert(e.message)}};
$("requestRows").onclick=async e=>{const id=e.target.dataset.approve||e.target.dataset.reject;if(!id)return;try{const {updateDoc}=await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");await updateDoc(doc(db,"requests",id),{status:e.target.dataset.approve?"approved":"rejected",reviewedBy:user.uid,reviewedAt:serverTimestamp()});await refresh()}catch(err){alert(err.message)}};
$("csvBtn").onclick=()=>{const rows=[["الموظف","الفرع","الحركة","التاريخ"],...attendance.map(a=>[a.name||a.email,branchName(a.branchId),a.type==="in"?"حضور":"انصراف",a.createdAt?.toDate?a.createdAt.toDate().toLocaleString("ar-EG"):""])];const csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="sweet-home-attendance.csv";a.click();URL.revokeObjectURL(a.href)};
try{init()}catch(e){$("loginError").textContent=e.message;$("loginError").textContent+="\nافتح ملف firebase-config.js وضع بيانات مشروع Firebase الجديد أولاً."}
