import React, { useState, useEffect, Component } from 'react';
import { 
  Printer, Image as ImageIcon, Lock, Unlock,
  Layout, Book, Award, GraduationCap, FileText, 
  Loader2, AlertCircle, User, Heart, Star, ShieldCheck,
  CheckCircle, X, Plus, ChevronRight,
  LayoutGrid, Target, TrendingUp, Check, FileDown, CloudUpload, RefreshCw, ClipboardCheck
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// --- Error Boundary ---
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-8 text-center">
          <div className="bg-white p-10 rounded-3xl shadow-2xl border border-red-100 max-w-md">
            <AlertCircle size={80} className="text-red-500 mx-auto mb-6" />
            <h2 className="text-2xl font-black text-gray-800 mb-4">ระบบขัดข้อง</h2>
            <p className="text-gray-600 mb-8 leading-relaxed">{this.state.error?.toString()}</p>
            <button onClick={() => window.location.reload()} className="w-full py-4 bg-[#A73B24] text-white rounded-2xl font-bold">โหลดใหม่</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const printStyles = `
  @media print {
    @page { size: A4; margin: 0; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white; }
    .no-print { display: none !important; }
    .a4-page {
      width: 210mm !important;
      height: 297mm !important;
      margin: 0 !important;
      box-shadow: none !important;
      page-break-after: always;
      position: relative;
      overflow: hidden;
    }
  }
`;

const initialData = {
  settings: { fitMode: 'cover' },
  p1_cover: { name: '', school: '', faculty: 'FACULTY OF MEDICINE', image: '', year: '2024-2025' },
  p2_profile: { image: '', nickname: '', dob: '', phone: '', email: '', motto: '' },
  p3_education: { 
    levels: [
      { level: 'ประถมศึกษา', school: '', year: '', gpa: '' },
      { level: 'มัธยมศึกษาตอนต้น', school: '', year: '', gpa: '' },
      { level: 'มัธยมศึกษาตอนปลาย', school: '', year: '', gpa: '' }
    ] 
  },
  p4_scores: { gpax: '', ielts: '', tgat: '', transcriptImage: '' },
  p5_academic: { title: 'ผลงานด้านวิชาการ', activities: [] },
  p6_volunteer: { title: 'จิตอาสาและบริการสังคม', activities: [] },
  p7_leadership: { title: 'ทักษะความเป็นผู้นำ', activities: [] },
  p8_ethics: { title: 'คุณธรรมและจริยธรรม', activities: [] },
  p9_certs: { images: [] },
  p10_thankyou: { text: 'ขอบคุณคณะกรรมการทุกท่าน', image: '' }
};

function MainApp() {
  const [activePage, setActivePage] = useState(0); 
  const [data, setData] = useState(initialData);
  const [isEditorMode, setIsEditorMode] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [db, setDb] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
        if (!firebaseConfig) { setLoading(false); return; }

        const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
        const auth = getAuth(app);
        const firestore = getFirestore(app);
        setDb(firestore);

        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }

        onAuthStateChanged(auth, (u) => {
          setUser(u);
          setLoading(false);
        });
      } catch (err) {
        console.error("Firebase Init Error:", err);
        setLoading(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'kku-med-v5';
    const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'portfolio');
    
    const unsub = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        setData(snap.data());
      }
    }, (error) => console.error("Firestore Listen Error:", error));

    return () => unsub();
  }, [user, db]);

  const saveToCloud = async (customData = data) => {
    if (!user || !db) return;
    setIsSaving(true);
    try {
      const appId = typeof __app_id !== 'undefined' ? __app_id : 'kku-med-v5';
      const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'portfolio');
      await setDoc(docRef, customData);
    } catch (e) {
      console.error("Cloud Save Error:", e);
    } finally {
      setTimeout(() => setIsSaving(false), 1000);
    }
  };

  const updateData = (newData) => {
    setData(newData);
    if (isEditorMode) {
      const timer = setTimeout(() => saveToCloud(newData), 2000);
      return () => clearTimeout(timer);
    }
  };

  const getPageCompletion = (pageId, currentData) => {
    switch (pageId) {
      case 1: return !!(currentData.p1_cover.name && currentData.p1_cover.image);
      case 2: return !!(currentData.p2_profile.nickname && currentData.p2_profile.image && currentData.p2_profile.email);
      case 3: return currentData.p3_education.levels.every(l => !!l.school && !!l.gpa);
      case 4: return !!(currentData.p4_scores.gpax && currentData.p4_scores.transcriptImage);
      case 5: return (currentData.p5_academic.activities?.length || 0) > 0;
      case 6: return (currentData.p6_volunteer.activities?.length || 0) > 0;
      case 7: return (currentData.p7_leadership.activities?.length || 0) > 0;
      case 8: return (currentData.p8_ethics.activities?.length || 0) > 0;
      case 9: return (currentData.p9_certs.images?.length || 0) >= 2;
      case 10: return !!currentData.p10_thankyou.image;
      default: return false;
    }
  };

  const calculateProgress = () => {
    let score = 0;
    const totalPages = 10;
    for(let i=1; i<=totalPages; i++) {
      if(getPageCompletion(i, data)) score++;
    }
    return Math.round((score / totalPages) * 100);
  };

  const handleFieldChange = (pageKey, field, value) => {
    updateData({ ...data, [pageKey]: { ...data[pageKey], [field]: value } });
  };

  const handleActivityChange = (pageKey, index, field, value) => {
    const nextActivities = [...data[pageKey].activities];
    nextActivities[index] = { ...nextActivities[index], [field]: value };
    updateData({ ...data, [pageKey]: { ...data[pageKey], activities: nextActivities } });
  };

  const addActivity = (pageKey) => {
    const nextActivities = [...(data[pageKey].activities || []), { title: '', detail: '', image: '', date: '' }];
    updateData({ ...data, [pageKey]: { ...data[pageKey], activities: nextActivities } });
  };

  const removeActivity = (pageKey, index) => {
    const nextActivities = data[pageKey].activities.filter((_, i) => i !== index);
    updateData({ ...data, [pageKey]: { ...data[pageKey], activities: nextActivities } });
  };

  const addCertificate = () => {
    const nextCerts = [...(data.p9_certs.images || []), ''];
    updateData({ ...data, p9_certs: { ...data.p9_certs, images: nextCerts } });
  };

  const removeCertificate = (index) => {
    const nextCerts = data.p9_certs.images.filter((_, i) => i !== index);
    updateData({ ...data, p9_certs: { ...data.p9_certs, images: nextCerts } });
  };

  const handleImage = (e, callback) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1500000) { alert("ไฟล์ใหญ่เกินไป (จำกัด 1.5MB)"); return; }
      const reader = new FileReader();
      reader.onloadend = () => callback(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const menuItems = [
    { id: 0, label: 'Dashboard', icon: LayoutGrid, key: 'dashboard' },
    { id: 1, label: 'หน้าปก', icon: Layout, key: 'p1_cover' },
    { id: 2, label: 'ประวัติส่วนตัว', icon: User, key: 'p2_profile' },
    { id: 3, label: 'การศึกษา', icon: GraduationCap, key: 'p3_education' },
    { id: 4, label: 'ผลการเรียน', icon: FileText, key: 'p4_scores' },
    { id: 5, label: 'ผลงานวิชาการ', icon: Book, key: 'p5_academic' },
    { id: 6, label: 'จิตอาสา', icon: Heart, key: 'p6_volunteer' },
    { id: 7, label: 'ผู้นำ/กิจกรรม', icon: Star, key: 'p7_leadership' },
    { id: 8, label: 'จริยธรรม', icon: ShieldCheck, key: 'p8_ethics' },
    { id: 9, label: 'เกียรติบัตร', icon: Award, key: 'p9_certs' },
    { id: 10, label: 'ปิดท้าย', icon: CheckCircle, key: 'p10_thankyou' },
  ];

  const progress = calculateProgress();
  const getTotalActivities = (d) => (d.p5_academic.activities?.length || 0) + (d.p6_volunteer.activities?.length || 0) + (d.p7_leadership.activities?.length || 0) + (d.p8_ethics.activities?.length || 0);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-white"><Loader2 className="animate-spin text-[#A73B24]" size={40} /></div>;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <style dangerouslySetInnerHTML={{ __html: printStyles }} />
      
      <nav className="no-print h-16 bg-[#A73B24] px-6 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white rounded flex items-center justify-center text-[#A73B24] font-black">มข</div>
          <span className="text-white font-bold text-xs uppercase tracking-tighter">MED Portfolio Manager</span>
        </div>
        <div className="flex items-center gap-4">
          {user && (
            <button 
              onClick={() => saveToCloud()}
              disabled={isSaving}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${isSaving ? 'bg-green-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {isSaving ? <RefreshCw size={14} className="animate-spin" /> : <CloudUpload size={14}/>}
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกไปที่คลาวด์'}
            </button>
          )}
          <button 
            onClick={() => isEditorMode ? setIsEditorMode(false) : setShowLogin(true)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${isEditorMode ? 'bg-white text-[#A73B24]' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            {isEditorMode ? <Unlock size={14}/> : <Lock size={14}/>} {isEditorMode ? 'ปิดการแก้ไข' : 'เปิดโหมดแก้ไข'}
          </button>
          <button onClick={() => window.print()} className="bg-white/20 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-white/30"><Printer size={14}/> พิมพ์ PDF</button>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden no-print">
        <aside className="w-64 bg-white border-r border-slate-200 p-4 flex flex-col gap-1 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left ${activePage === item.id ? 'bg-[#A73B24] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <item.icon size={18} />
              <div className="flex-1">
                <span className="text-xs font-bold block">{item.label}</span>
                {item.id !== 0 && (
                  <div className="w-full h-1 bg-slate-100 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-green-400" style={{ width: getPageCompletion(item.id, data) ? '100%' : '0%' }}></div>
                  </div>
                )}
              </div>
            </button>
          ))}
        </aside>

        <main className="flex-1 overflow-y-auto p-10 flex flex-col items-center gap-12 bg-slate-50 custom-scrollbar">
          {activePage === 0 ? (
            <div className="w-full max-w-5xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="bg-white p-12 rounded-[3.5rem] shadow-xl border border-slate-100 relative overflow-hidden flex items-center gap-12">
                  <div className="relative w-48 h-48 shrink-0">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-slate-50" />
                      <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={552.92} strokeDashoffset={552.92 - (552.92 * progress) / 100} strokeLinecap="round" className="text-[#A73B24] transition-all duration-1000 ease-out" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-5xl font-black text-slate-800">{progress}%</span>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Complete</span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-4xl font-black text-slate-800 mb-2">Portfolio Progress</h2>
                    <p className="text-slate-500 font-medium mb-6">ความก้าวหน้าในการเตรียมแฟ้มสะสมผลงานของคุณ</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${progress > 70 ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}><TrendingUp size={20} /></div>
                        <div><p className="text-[10px] font-black text-slate-400 uppercase">Status</p><p className="text-sm font-bold text-slate-700">{progress === 100 ? 'พร้อมยื่นแล้ว!' : 'กำลังดำเนินการ'}</p></div>
                      </div>
                      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl">
                        <div className="w-10 h-10 rounded-xl bg-[#A73B24]/10 text-[#A73B24] flex items-center justify-center"><Target size={20} /></div>
                        <div><p className="text-[10px] font-black text-slate-400 uppercase">GPAX</p><p className="text-sm font-bold text-slate-700">{data.p4_scores.gpax || '0.00'}</p></div>
                      </div>
                    </div>
                  </div>
               </div>
               <div className="grid grid-cols-3 gap-6">
                  <div className="col-span-2 bg-white p-8 rounded-[2.5rem] shadow-lg border border-slate-100">
                    <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2"><ClipboardCheck className="text-[#A73B24]" /> Checklist</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {menuItems.filter(i => i.id !== 0).map(item => {
                        const isDone = getPageCompletion(item.id, data);
                        return (
                          <div key={item.id} className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${isDone ? 'bg-green-50 border-green-100' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                            <div className="flex items-center gap-3">
                              <item.icon size={16} className={isDone ? 'text-green-500' : 'text-slate-400'} />
                              <span className={`text-xs font-bold ${isDone ? 'text-green-700' : 'text-slate-500'}`}>{item.label}</span>
                            </div>
                            {isDone ? <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white"><Check size={14} strokeWidth={4} /></div> : <div className="w-6 h-6 border-2 border-slate-200 rounded-full"></div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="bg-[#A73B24] p-8 rounded-[2.5rem] shadow-xl text-white">
                    <h4 className="text-lg font-black mb-1">สรุปข้อมูลสถิติ</h4>
                    <p className="text-white/60 text-xs mb-6 font-bold uppercase tracking-widest">Profile Stats</p>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between"><span className="text-xs font-bold text-white/70">GPAX รวม</span><span className="text-xl font-black">{data.p4_scores.gpax || '0.00'}</span></div>
                      <div className="flex items-center justify-between"><span className="text-xs font-bold text-white/70">รวมกิจกรรม</span><span className="text-xl font-black">{getTotalActivities(data)} รายการ</span></div>
                      <div className="flex items-center justify-between"><span className="text-xs font-bold text-white/70">Cloud Sync</span><span className="text-xs font-bold uppercase">{user ? 'Online' : 'Offline'}</span></div>
                    </div>
                  </div>
               </div>
            </div>
          ) : (
            <>
              <div className="bg-white shadow-2xl ring-1 ring-slate-200 shrink-0 mb-10 overflow-hidden" style={{ width: '210mm', height: '297mm' }}>
                <PageRenderer pageId={activePage} data={data} />
              </div>
              {isEditorMode && (
                <div className="w-full max-w-[850px] bg-white rounded-[2.5rem] p-10 shadow-xl border border-slate-200 mb-20">
                   <div className="flex items-center justify-between mb-8 pb-4 border-b">
                      <div className="flex items-center gap-4">
                         <div className="w-12 h-12 bg-[#A73B24]/5 text-[#A73B24] rounded-2xl flex items-center justify-center">
                            {React.createElement(menuItems.find(m => m.id === activePage).icon, { size: 24 })}
                         </div>
                         <h3 className="text-2xl font-black text-slate-800">{menuItems.find(m => m.id === activePage).label}</h3>
                      </div>
                      {isSaving && <div className="text-[10px] font-black text-green-500 uppercase flex items-center gap-2"><Loader2 size={12} className="animate-spin" /> Auto-Saving</div>}
                   </div>
                   
                   {activePage === 1 && (
                     <div className="grid grid-cols-2 gap-6">
                        <InputGroup label="ชื่อ-นามสกุล" value={data.p1_cover.name} onChange={v => handleFieldChange('p1_cover', 'name', v)} />
                        <InputGroup label="โรงเรียน" value={data.p1_cover.school} onChange={v => handleFieldChange('p1_cover', 'school', v)} />
                        <InputGroup label="คณะ/สาขา" value={data.p1_cover.faculty} onChange={v => handleFieldChange('p1_cover', 'faculty', v)} />
                        <InputGroup label="ปีการศึกษา" value={data.p1_cover.year} onChange={v => handleFieldChange('p1_cover', 'year', v)} />
                        <div className="col-span-2"><ImageUpload label="รูปหน้าปก" img={data.p1_cover.image} onFile={e => handleImage(e, res => handleFieldChange('p1_cover', 'image', res))} /></div>
                     </div>
                   )}

                   {activePage === 2 && (
                     <div className="grid grid-cols-2 gap-6">
                        <InputGroup label="ชื่อเล่น" value={data.p2_profile.nickname} onChange={v => handleFieldChange('p2_profile', 'nickname', v)} />
                        <InputGroup label="วัน/เดือน/ปี เกิด" value={data.p2_profile.dob} onChange={v => handleFieldChange('p2_profile', 'dob', v)} />
                        <InputGroup label="เบอร์โทรศัพท์" value={data.p2_profile.phone} onChange={v => handleFieldChange('p2_profile', 'phone', v)} />
                        <InputGroup label="อีเมล" value={data.p2_profile.email} onChange={v => handleFieldChange('p2_profile', 'email', v)} />
                        <div className="col-span-2"><InputGroup label="คติประจำใจ" value={data.p2_profile.motto} onChange={v => handleFieldChange('p2_profile', 'motto', v)} /></div>
                        <div className="col-span-2"><ImageUpload label="รูปประวัติส่วนตัว" img={data.p2_profile.image} onFile={e => handleImage(e, res => handleFieldChange('p2_profile', 'image', res))} /></div>
                     </div>
                   )}

                   {activePage === 3 && (
                      <div className="space-y-6">
                        {data.p3_education.levels.map((lvl, i) => (
                           <div key={i} className="p-6 bg-slate-50 rounded-2xl border">
                              <p className="text-[10px] font-black text-[#A73B24] uppercase mb-4 tracking-widest">{lvl.level}</p>
                              <div className="grid grid-cols-2 gap-4">
                                <InputGroup label="ชื่อโรงเรียน" value={lvl.school} onChange={v => {
                                   const next = [...data.p3_education.levels];
                                   next[i].school = v;
                                   updateData({...data, p3_education: {...data.p3_education, levels: next}});
                                }} />
                                <div className="grid grid-cols-2 gap-4">
                                   <InputGroup label="ปีที่จบ" value={lvl.year} onChange={v => {
                                      const next = [...data.p3_education.levels];
                                      next[i].year = v;
                                      updateData({...data, p3_education: {...data.p3_education, levels: next}});
                                   }} />
                                   <InputGroup label="GPA" value={lvl.gpa} onChange={v => {
                                      const next = [...data.p3_education.levels];
                                      next[i].gpa = v;
                                      updateData({...data, p3_education: {...data.p3_education, levels: next}});
                                   }} />
                                </div>
                              </div>
                           </div>
                        ))}
                      </div>
                   )}

                   {activePage === 4 && (
                      <div className="grid grid-cols-2 gap-6">
                         <div className="col-span-2 bg-[#A73B24]/5 p-8 rounded-3xl border border-[#A73B24]/20">
                            <InputGroup label="GPAX สะสม" value={data.p4_scores.gpax} onChange={v => handleFieldChange('p4_scores', 'gpax', v)} />
                         </div>
                         <div className="col-span-2"><ImageUpload label="รูปใบ ปพ.1" img={data.p4_scores.transcriptImage} onFile={e => handleImage(e, res => handleFieldChange('p4_scores', 'transcriptImage', res))} /></div>
                         <InputGroup label="TGAT" value={data.p4_scores.tgat} onChange={v => handleFieldChange('p4_scores', 'tgat', v)} />
                         <InputGroup label="Eng Score" value={data.p4_scores.ielts} onChange={v => handleFieldChange('p4_scores', 'ielts', v)} />
                      </div>
                   )}

                   {[5,6,7,8].includes(activePage) && (
                     <div className="space-y-10">
                        {(data[menuItems[activePage].key].activities || []).map((act, i) => (
                          <div key={i} className="p-8 bg-slate-50 rounded-3xl border relative group">
                             <button onClick={() => removeActivity(menuItems[activePage].key, i)} className="absolute top-4 right-4 p-2 bg-white text-red-500 rounded-lg shadow-sm hover:bg-red-500 hover:text-white transition-all"><Trash2 size={16}/></button>
                             <div className="grid grid-cols-2 gap-6">
                                <InputGroup label="ชื่อกิจกรรม" value={act.title} onChange={v => handleActivityChange(menuItems[activePage].key, i, 'title', v)} />
                                <InputGroup label="วันที่" value={act.date} onChange={v => handleActivityChange(menuItems[activePage].key, i, 'date', v)} />
                                <div className="col-span-2"><textarea className="w-full p-4 rounded-xl border border-slate-100 text-sm h-28 outline-none focus:border-[#A73B24] font-medium" placeholder="รายละเอียด" value={act.detail} onChange={e => handleActivityChange(menuItems[activePage].key, i, 'detail', e.target.value)} /></div>
                                <div className="col-span-2"><ImageUpload label="รูปหลักฐาน" img={act.image} onFile={e => handleImage(e, res => handleActivityChange(menuItems[activePage].key, i, 'image', res))} /></div>
                             </div>
                          </div>
                        ))}
                        <button onClick={() => addActivity(menuItems[activePage].key)} className="w-full py-10 border-2 border-dashed border-slate-300 rounded-3xl text-slate-400 font-bold flex flex-col items-center justify-center gap-2 hover:bg-[#A73B24]/5 hover:border-[#A73B24] hover:text-[#A73B24] transition-all"><Plus size={24}/> เพิ่มรายการ</button>
                     </div>
                   )}

                   {activePage === 9 && (
                     <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                           {(data.p9_certs.images || []).map((img, i) => (
                             <div key={i} className="relative group p-4 bg-slate-50 rounded-3xl border">
                                <button onClick={() => removeCertificate(i)} className="absolute -top-2 -right-2 p-2 bg-red-500 text-white rounded-full shadow-lg z-20"><X size={14}/></button>
                                <ImageUpload label={`เกียรติบัตรที่ ${i+1}`} img={img} onFile={e => handleImage(e, res => {
                                   const next = [...data.p9_certs.images];
                                   next[i] = res;
                                   updateData({ ...data, p9_certs: { ...data.p9_certs, images: next } });
                                })} />
                             </div>
                           ))}
                        </div>
                        <button onClick={addCertificate} className="w-full py-10 border-2 border-dashed border-slate-300 rounded-3xl text-slate-400 font-bold flex items-center justify-center gap-2"><Plus size={24}/> เพิ่มใบเกียรติบัตร</button>
                     </div>
                   )}

                   {activePage === 10 && (
                      <div className="space-y-6">
                         <InputGroup label="ข้อความขอบคุณ" value={data.p10_thankyou.text} onChange={v => handleFieldChange('p10_thankyou', 'text', v)} />
                         <ImageUpload label="รูปภาพประกอบ" img={data.p10_thankyou.image} onFile={e => handleImage(e, res => handleFieldChange('p10_thankyou', 'image', res))} />
                      </div>
                   )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {showLogin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
           <form onSubmit={(e)=>{e.preventDefault(); if(password==='1234'){ setIsEditorMode(true); setShowLogin(false); setPassword(''); }else{alert('รหัสผ่านไม่ถูกต้อง');}}} className="bg-white rounded-[2.5rem] p-12 w-full max-w-[420px] text-center shadow-2xl">
              <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-[#A73B24] mx-auto mb-8 border border-slate-100 shadow-sm"><Lock size={40}/></div>
              <h2 className="text-3xl font-black mb-2 text-slate-800 tracking-tight">โหมดแก้ไขข้อมูล</h2>
              <input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full p-5 bg-slate-50 border border-slate-200 rounded-2xl mb-6 text-center text-3xl font-black tracking-widest outline-none" placeholder="••••" autoFocus />
              <div className="flex gap-4">
                 <button type="button" onClick={() => setShowLogin(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold">ยกเลิก</button>
                 <button type="submit" className="flex-1 py-4 bg-[#A73B24] text-white rounded-2xl font-bold">ยืนยัน</button>
              </div>
           </form>
        </div>
      )}
    </div>
  );
}

// --- Sub-components ---
const Trash2 = ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6m4-6v6" /></svg>;

const ProfileField = ({ label, value }) => (
  <div className="border-b-2 border-slate-50 pb-2">
    <p className="text-[10px] font-black text-[#A73B24] uppercase tracking-widest mb-1 opacity-70">{label}</p>
    <p className="text-2xl font-black text-slate-800">{value || '-'}</p>
  </div>
);

const InputGroup = ({ label, value, onChange }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">{label}</label>
    <input type="text" value={value || ''} onChange={e => onChange(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-[#A73B24] font-bold text-sm" placeholder={label} />
  </div>
);

const ImageUpload = ({ label, img, onFile }) => (
  <div className="space-y-3">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">{label}</label>
    <div className="relative h-48 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden hover:border-[#A73B24] group cursor-pointer">
      {img ? <img src={img} className="w-full h-full object-contain p-4" alt="Upload" /> : (
        <div className="text-center">
            <ImageIcon size={40} className="text-slate-200 mx-auto mb-2 group-hover:text-[#A73B24]" />
            <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">อัปโหลดรูป</p>
        </div>
      )}
      <input type="file" accept="image/*" onChange={onFile} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
    </div>
  </div>
);

const PageRenderer = ({ pageId, data }) => {
  const container = "w-full h-full relative overflow-hidden bg-white p-20 flex flex-col";
  const headerUnderline = "h-2 w-24 bg-[#A73B24] rounded-full mt-4";

  if (pageId === 1) return (
    <div className="w-full h-full relative overflow-hidden bg-white flex">
       <div className="absolute top-0 right-0 w-[55%] h-full bg-[#A73B24]" style={{ clipPath: 'polygon(20% 0%, 100% 0%, 100% 100%, 0% 100%)' }}></div>
       <div className="flex-1 flex p-16 z-10">
          <div className="w-[50%] flex flex-col justify-between">
             <div>
                <div className="w-16 h-16 bg-[#A73B24] rounded-2xl mb-12 flex items-center justify-center text-white font-black text-2xl">มข</div>
                <h1 className="text-[120px] font-black text-[#A73B24] leading-[0.7] tracking-tighter">PORT</h1>
                <h1 className="text-[120px] font-black text-slate-800 leading-[0.7] tracking-tighter mb-10">FOLIO</h1>
                <p className="text-2xl font-black text-slate-400 tracking-[0.3em] uppercase">{data.p1_cover.faculty}</p>
             </div>
             <div>
                <p className="text-[10px] font-black text-[#A73B24] tracking-[0.5em] mb-4 border-l-4 border-[#A73B24] pl-4 uppercase">Submitted by</p>
                <h2 className="text-6xl font-black text-slate-800 mb-2 leading-tight">{data.p1_cover.name || 'ชื่อ-นามสกุล'}</h2>
                <p className="text-xl font-bold text-slate-400">{data.p1_cover.school || 'โรงเรียน'}</p>
             </div>
          </div>
          <div className="w-[50%] flex items-center justify-center relative">
             <div className="w-full h-[80%] bg-slate-50 rounded-[3rem] border-[16px] border-white shadow-2xl overflow-hidden flex items-center justify-center transform rotate-2">
                {data.p1_cover.image ? <img src={data.p1_cover.image} className="w-full h-full object-cover" alt="Cover" /> : <ImageIcon size={64} className="text-slate-200" />}
             </div>
          </div>
       </div>
    </div>
  );

  if (pageId === 2) return (
    <div className={container}>
       <div className="mb-16"><h2 className="text-7xl font-black text-slate-800 tracking-tighter uppercase leading-none">Profile</h2><div className={headerUnderline}></div></div>
       <div className="flex gap-20 flex-1 items-start">
          <div className="w-[45%] aspect-[3/4.2] rounded-[3rem] overflow-hidden border-[12px] border-white shadow-2xl bg-slate-50 flex items-center justify-center relative transform -rotate-1">
             {data.p2_profile.image ? <img src={data.p2_profile.image} className="w-full h-full object-cover" alt="Profile" /> : <User size={80} className="text-slate-200" />}
          </div>
          <div className="flex-1 space-y-10 pt-6">
             <ProfileField label="Full Name" value={data.p1_cover.name} />
             <ProfileField label="Nickname" value={data.p2_profile.nickname} />
             <ProfileField label="Date of Birth" value={data.p2_profile.dob} />
             <ProfileField label="Email" value={data.p2_profile.email} />
             <div className="pt-8"><p className="text-[10px] font-black text-[#A73B24] uppercase tracking-widest mb-3">Motto</p><div className="p-6 bg-[#A73B24]/5 border-l-4 border-[#A73B24] rounded-r-2xl italic font-bold text-slate-600 italic">"{data.p2_profile.motto || '-'}"</div></div>
          </div>
       </div>
    </div>
  );

  if (pageId === 3) return (
    <div className={container}>
       <div className="mb-16"><h2 className="text-7xl font-black text-slate-800 tracking-tighter uppercase leading-none">Education</h2><div className={headerUnderline}></div></div>
       <div className="space-y-8 flex-1">
          {data.p3_education.levels.map((lvl, i) => (
             <div key={i} className="p-12 bg-slate-50 rounded-[2.5rem] flex items-center justify-between shadow-sm border border-slate-100">
                <div className="flex items-center gap-8">
                   <div className="w-16 h-16 bg-[#A73B24] text-white rounded-2xl flex items-center justify-center font-black text-xl">{i+1}</div>
                   <div><h3 className="text-3xl font-black text-slate-800">{lvl.level}</h3><p className="text-lg font-bold text-slate-400 mt-1">{lvl.school || '-'}</p></div>
                </div>
                <div className="text-right"><div className="px-4 py-1 bg-white text-[#A73B24] border border-[#A73B24]/20 rounded-full text-xs font-black mb-3 inline-block">GPA {lvl.gpa || '0.00'}</div><p className="text-2xl font-black text-slate-800 tracking-tight">{lvl.year || '-'}</p></div>
             </div>
          ))}
       </div>
    </div>
  );

  if (pageId === 4) return (
    <div className={container}>
       <div className="mb-12"><h2 className="text-7xl font-black text-slate-800 tracking-tighter uppercase leading-none">Transcript</h2><div className={headerUnderline}></div></div>
       <div className="flex gap-10 h-full">
          <div className="w-1/3 space-y-8">
             <div className="bg-[#A73B24] text-white p-12 rounded-[3.5rem] shadow-2xl relative overflow-hidden"><p className="text-[10px] font-black uppercase tracking-[0.4em] mb-4 opacity-70">GPAX</p><h3 className="text-[80px] font-black leading-none">{data.p4_scores.gpax || '0.00'}</h3></div>
             {data.p4_scores.tgat && <div className="bg-slate-50 p-8 rounded-[3rem] border-4 border-white shadow-lg"><p className="text-[10px] font-black text-slate-400 uppercase mb-2">TGAT</p><p className="text-4xl font-black text-slate-800">{data.p4_scores.tgat}</p></div>}
          </div>
          <div className="flex-1 bg-white border-8 border-slate-50 rounded-[4rem] shadow-xl overflow-hidden flex items-center justify-center">
             {data.p4_scores.transcriptImage ? <img src={data.p4_scores.transcriptImage} className="w-full h-full object-contain p-8" alt="Transcript" /> : <FileText size={80} className="text-slate-100" />}
          </div>
       </div>
    </div>
  );

  if ([5,6,7,8].includes(pageId)) {
    const keyMap = { 5: 'p5_academic', 6: 'p6_volunteer', 7: 'p7_leadership', 8: 'p8_ethics' };
    const pageData = data[keyMap[pageId]];
    return (
      <div className={container}>
         <div className="mb-16"><h2 className="text-6xl font-black text-slate-800 tracking-tighter uppercase leading-none">{pageData.title}</h2><div className={headerUnderline}></div></div>
         <div className="space-y-12 overflow-y-auto pr-4 custom-scrollbar">
            {(pageData.activities || []).map((act, i) => (
              <div key={i} className="flex gap-12">
                 <div className="w-[42%] aspect-[4/3] bg-slate-100 rounded-[2.5rem] overflow-hidden border-8 border-white shadow-xl shrink-0">
                    {act.image ? <img src={act.image} className="w-full h-full object-cover" alt="Act" /> : <ImageIcon size={32} className="text-slate-200" />}
                 </div>
                 <div className="flex-1 pt-4">
                    <p className="text-sm font-black text-[#A73B24] mb-4 uppercase">{act.date || 'ปี พ.ศ.'}</p>
                    <h3 className="text-3xl font-black text-slate-800 mb-4">{act.title || 'ชื่อกิจกรรม'}</h3>
                    <p className="text-lg text-slate-500 font-medium">{act.detail || '-'}</p>
                 </div>
              </div>
            ))}
         </div>
      </div>
    );
  }

  if (pageId === 9) return (
    <div className={container}>
       <div className="mb-16"><h2 className="text-7xl font-black text-slate-800 tracking-tighter uppercase leading-none">Certificates</h2><div className={headerUnderline}></div></div>
       <div className="grid grid-cols-2 gap-10">
          {(data.p9_certs.images || []).map((img, i) => (
             <div key={i} className="aspect-[1.414/1] bg-slate-50 border-[10px] border-white shadow-2xl rounded-[2.5rem] overflow-hidden">
                {img ? <img src={img} className="w-full h-full object-contain p-2" alt="Cert" /> : <Award size={48} className="text-slate-200" />}
             </div>
          ))}
       </div>
    </div>
  );

  if (pageId === 10) return (
    <div className="w-full h-full flex flex-col items-center justify-center p-20 text-center bg-slate-50">
       <div className="w-44 h-44 bg-[#A73B24] rounded-[3.5rem] text-white flex items-center justify-center mb-12 shadow-2xl rotate-6"><CheckCircle size={90}/></div>
       <h2 className="text-[110px] font-black text-slate-800 mb-4 tracking-tighter uppercase leading-none">THANK YOU</h2>
       <p className="text-3xl font-black text-slate-400 max-w-xl uppercase tracking-[0.2em]">{data.p10_thankyou.text}</p>
       <div className="mt-20 w-56 aspect-square rounded-full border-8 border-white overflow-hidden shadow-2xl grayscale">
          {data.p10_thankyou.image ? <img src={data.p10_thankyou.image} className="w-full h-full object-cover" alt="Thank You" /> : <div className="w-full h-full bg-slate-200" />}
       </div>
    </div>
  );

  return null;
};

export default function App() { return <ErrorBoundary><MainApp /></ErrorBoundary>; }	