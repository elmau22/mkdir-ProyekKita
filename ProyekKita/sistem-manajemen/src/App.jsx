import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  Briefcase, 
  LayoutDashboard, 
  Mail, 
  MessageCircle, 
  Plus, 
  CheckCircle,
  Clock,
  Lock,
  LogOut
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { getFirestore, collection, doc, onSnapshot, addDoc, updateDoc } from 'firebase/firestore';

// Konfigurasi Firebase Anda
const firebaseConfig = {
  apiKey: "AIzaSyC_CgxP9ylWxAvVVVsjQf31AJQjScDGHVE",
  authDomain: "sistem-manajemen-app.firebaseapp.com",
  projectId: "sistem-manajemen-app",
  storageBucket: "sistem-manajemen-app.firebasestorage.app",
  messagingSenderId: "120992134877",
  appId: "1:120992134877:web:78e6a109c4613e70d10d34"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'sys-manage-app';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  
  // State untuk Form Login/Register
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // ==========================================
  // DATABASE & STATE MANAGEMENT
  // ==========================================
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [schedules, setSchedules] = useState([]);

  // 1. Pantau Status Login Pengguna
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Sinkronisasi Data (Hanya berjalan jika user sudah login)
  useEffect(() => {
    if (!user) return;

    const clientsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'clients');
    const unsubClients = onSnapshot(clientsRef, (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const projectsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'projects');
    const unsubProjects = onSnapshot(projectsRef, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const schedulesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'schedules');
    const unsubSchedules = onSnapshot(schedulesRef, (snapshot) => {
      setSchedules(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubClients();
      unsubProjects();
      unsubSchedules();
    };
  }, [user]);

  // ==========================================
  // FUNGSI AUTENTIKASI (Login, Register, Logout)
  // ==========================================
  const handleAuthentication = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (isLoginMode) {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        alert("Akun berhasil dibuat! Anda sekarang otomatis masuk.");
      }
    } catch (error) {
      console.error(error);
      if (error.code === 'auth/email-already-in-use') setAuthError('Email ini sudah terdaftar.');
      else if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') setAuthError('Email atau Password salah.');
      else if (error.code === 'auth/weak-password') setAuthError('Password terlalu lemah (minimal 6 karakter).');
      else setAuthError('Terjadi kesalahan. Pastikan format email benar.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setActiveTab('dashboard'); // Reset tab saat logout
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  // ==========================================
  // FUNGSI AKSI (WhatsApp, Email, Add Data)
  // ==========================================
  const handleFollowUpWA = (phone, name) => {
    const message = encodeURIComponent(`Halo Bpk/Ibu ${name}, saya ingin menindaklanjuti progres pertemuan kita sebelumnya...`);
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  const handleFollowUpEmail = (email, name) => {
    const subject = encodeURIComponent('Follow Up Project');
    const body = encodeURIComponent(`Halo Bpk/Ibu ${name},\n\nSemoga hari Anda menyenangkan...`);
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, '_blank');
  };

  const addClient = async (e) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.target);
    const newClient = {
      name: formData.get('name'),
      company: formData.get('company'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      status: 'Prospek Baru',
      createdAt: Date.now()
    };
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'clients'), newClient);
      e.target.reset();
    } catch (error) { console.error(error); }
  };

  const addProject = async (e) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.target);
    const newProject = {
      name: formData.get('name'),
      client: formData.get('client'),
      progress: Number(formData.get('progress')) || 0,
      status: 'Berjalan',
      createdAt: Date.now()
    };
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'projects'), newProject);
      e.target.reset();
    } catch (error) { console.error(error); }
  };

  const addSchedule = async (e) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.target);
    const newSchedule = {
      task: formData.get('task'),
      date: formData.get('date'),
      team: formData.get('team'),
      status: 'Pending',
      createdAt: Date.now()
    };
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'schedules'), newSchedule);
      e.target.reset();
    } catch (error) { console.error(error); }
  };

  // ==========================================
  // KOMPONEN TAMPILAN (VIEWS)
  // ==========================================
  const DashboardView = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Dashboard Utama</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-500 text-white p-6 rounded-xl shadow-md flex items-center justify-between">
          <div><p className="text-blue-100">Total Klien</p><h3 className="text-3xl font-bold">{clients.length}</h3></div>
          <Users size={40} className="opacity-50" />
        </div>
        <div className="bg-emerald-500 text-white p-6 rounded-xl shadow-md flex items-center justify-between">
          <div><p className="text-emerald-100">Proyek Berjalan</p><h3 className="text-3xl font-bold">{projects.length}</h3></div>
          <Briefcase size={40} className="opacity-50" />
        </div>
        <div className="bg-orange-500 text-white p-6 rounded-xl shadow-md flex items-center justify-between">
          <div><p className="text-orange-100">Jadwal Tertunda</p><h3 className="text-3xl font-bold">{schedules.filter(s => s.status !== 'Selesai').length}</h3></div>
          <Calendar size={40} className="opacity-50" />
        </div>
      </div>
    </div>
  );

  const ClientView = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Manajemen Klien</h2>
      <form onSubmit={addClient} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]"><label className="block text-sm text-gray-600 mb-1">Nama</label><input required name="name" className="w-full border rounded-lg p-2" /></div>
        <div className="flex-1 min-w-[200px]"><label className="block text-sm text-gray-600 mb-1">Perusahaan</label><input required name="company" className="w-full border rounded-lg p-2" /></div>
        <div className="flex-1 min-w-[200px]"><label className="block text-sm text-gray-600 mb-1">WhatsApp</label><input required name="phone" className="w-full border rounded-lg p-2" placeholder="628..." /></div>
        <div className="flex-1 min-w-[200px]"><label className="block text-sm text-gray-600 mb-1">Email</label><input required type="email" name="email" className="w-full border rounded-lg p-2" /></div>
        <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg flex items-center hover:bg-blue-700"><Plus size={18} className="mr-2" /> Tambah</button>
      </form>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b">
            <tr><th className="p-4">Nama</th><th className="p-4">Perusahaan</th><th className="p-4">Status</th><th className="p-4">Follow Up</th></tr>
          </thead>
          <tbody>
            {clients.map(client => (
              <tr key={client.id} className="border-b hover:bg-gray-50">
                <td className="p-4"><div className="font-medium text-gray-800">{client.name}</div><div className="text-sm text-gray-500">{client.phone}</div></td>
                <td className="p-4 text-gray-600">{client.company}</td>
                <td className="p-4"><span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">{client.status}</span></td>
                <td className="p-4 flex gap-2">
                  <button onClick={() => handleFollowUpWA(client.phone, client.name)} className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200"><MessageCircle size={18} /></button>
                  <button onClick={() => handleFollowUpEmail(client.email, client.name)} className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"><Mail size={18} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const ProjectView = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Pantau Proyek</h2>
      <form onSubmit={addProject} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]"><label className="block text-sm text-gray-600 mb-1">Nama Proyek</label><input required name="name" className="w-full border rounded-lg p-2" /></div>
        <div className="flex-1 min-w-[200px]"><label className="block text-sm text-gray-600 mb-1">Klien</label><input required name="client" className="w-full border rounded-lg p-2" /></div>
        <div className="flex-1 min-w-[150px]"><label className="block text-sm text-gray-600 mb-1">Progress (%)</label><input required type="number" min="0" max="100" name="progress" className="w-full border rounded-lg p-2" /></div>
        <button type="submit" className="bg-emerald-600 text-white px-6 py-2 rounded-lg flex items-center hover:bg-emerald-700"><Plus size={18} className="mr-2" /> Tambah</button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects.map(project => (
          <div key={project.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-4">
              <div><h3 className="font-bold text-lg text-gray-800">{project.name}</h3><p className="text-sm text-gray-500">{project.client}</p></div>
              <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full">{project.status}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2"><div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${project.progress}%` }}></div></div>
            <p className="text-sm text-right text-gray-600">{project.progress}% Selesai</p>
          </div>
        ))}
      </div>
    </div>
  );

  const ScheduleView = () => {
    const toggleStatus = async (item) => {
      try {
        await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'schedules', item.id), {
          status: item.status === 'Selesai' ? 'Pending' : 'Selesai'
        });
      } catch (error) { console.error(error); }
    };

    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-800">Jadwal & Tugas</h2>
        <form onSubmit={addSchedule} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]"><label className="block text-sm text-gray-600 mb-1">Tugas</label><input required name="task" className="w-full border rounded-lg p-2" /></div>
          <div className="flex-1 min-w-[150px]"><label className="block text-sm text-gray-600 mb-1">Tanggal</label><input required type="date" name="date" className="w-full border rounded-lg p-2" /></div>
          <div className="flex-1 min-w-[150px]"><label className="block text-sm text-gray-600 mb-1">Tim</label><input required name="team" className="w-full border rounded-lg p-2" /></div>
          <button type="submit" className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center hover:bg-orange-600"><Plus size={18} className="mr-2" /> Tambah</button>
        </form>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {schedules.map(schedule => (
            <div key={schedule.id} className="flex items-center justify-between p-4 border-b hover:bg-gray-50">
              <div className="flex items-center gap-4">
                <button onClick={() => toggleStatus(schedule)} className={schedule.status === 'Selesai' ? 'text-green-500' : 'text-gray-300'}><CheckCircle size={24} /></button>
                <div>
                  <h4 className={`font-semibold ${schedule.status === 'Selesai' ? 'line-through text-gray-400' : 'text-gray-800'}`}>{schedule.task}</h4>
                  <div className="flex items-center text-sm text-gray-500 gap-4 mt-1">
                    <span className="flex items-center gap-1"><Clock size={14} /> {schedule.date}</span>
                    <span className="flex items-center gap-1"><Users size={14} /> {schedule.team}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER LAYOUT
  // ==========================================
  if (isLoadingAuth) {
    return <div className="min-h-screen bg-slate-900 flex items-center justify-center"><p className="text-white">Memuat Sistem...</p></div>;
  }

  // Tampilan Halaman Login / Register
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md">
          <div className="flex justify-center mb-6"><div className="bg-blue-100 p-3 rounded-full text-blue-600"><Lock size={32} /></div></div>
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">{isLoginMode ? 'Login Sistem' : 'Buat Akun Baru'}</h2>
          <p className="text-center text-gray-500 mb-8">{isLoginMode ? 'Masukkan email dan password Anda' : 'Daftarkan email Anda untuk keamanan'}</p>
          
          <form onSubmit={handleAuthentication} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none" placeholder="admin@perusahaan.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} required className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none" placeholder="Minimal 6 karakter" />
            </div>
            {authError && <p className="text-red-500 text-sm font-medium">{authError}</p>}
            <button type="submit" className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition">
              {isLoginMode ? 'Masuk' : 'Daftar Akun'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-gray-600">
              {isLoginMode ? "Belum punya akun? " : "Sudah punya akun? "}
            </span>
            <button onClick={() => { setIsLoginMode(!isLoginMode); setAuthError(''); }} className="text-blue-600 font-semibold hover:underline">
              {isLoginMode ? 'Daftar di sini' : 'Login di sini'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Tampilan Dashboard Jika Sudah Login
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row font-sans">
      <nav className="w-full md:w-64 bg-slate-900 text-slate-300 flex flex-col shadow-xl">
        <div className="p-6">
          <h1 className="text-2xl font-extrabold text-white tracking-wider flex items-center gap-2"><Briefcase size={28} className="text-blue-500" /> SYS-MANAGE</h1>
          <p className="text-xs mt-2 text-slate-500">Akun: {user.email}</p>
        </div>
        <div className="flex flex-row md:flex-col p-4 md:p-0 overflow-x-auto md:overflow-visible gap-2 md:gap-0 flex-1">
          <button onClick={() => setActiveTab('dashboard')} className={`flex items-center gap-3 w-full p-4 hover:bg-slate-800 transition ${activeTab === 'dashboard' ? 'bg-slate-800 text-blue-400 border-l-4 border-blue-500' : ''}`}><LayoutDashboard size={20} /> <span className="hidden md:inline">Dashboard</span></button>
          <button onClick={() => setActiveTab('clients')} className={`flex items-center gap-3 w-full p-4 hover:bg-slate-800 transition ${activeTab === 'clients' ? 'bg-slate-800 text-blue-400 border-l-4 border-blue-500' : ''}`}><Users size={20} /> <span className="hidden md:inline">Klien & Follow Up</span></button>
          <button onClick={() => setActiveTab('projects')} className={`flex items-center gap-3 w-full p-4 hover:bg-slate-800 transition ${activeTab === 'projects' ? 'bg-slate-800 text-blue-400 border-l-4 border-blue-500' : ''}`}><Briefcase size={20} /> <span className="hidden md:inline">Pantau Proyek</span></button>
          <button onClick={() => setActiveTab('schedules')} className={`flex items-center gap-3 w-full p-4 hover:bg-slate-800 transition ${activeTab === 'schedules' ? 'bg-slate-800 text-blue-400 border-l-4 border-blue-500' : ''}`}><Calendar size={20} /> <span className="hidden md:inline">Jadwal & Tim</span></button>
        </div>
        <div className="p-4">
          <button onClick={handleLogout} className="flex items-center gap-3 w-full p-4 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition"><LogOut size={20} /> <span className="hidden md:inline">Keluar (Logout)</span></button>
        </div>
      </nav>

      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'clients' && <ClientView />}
          {activeTab === 'projects' && <ProjectView />}
          {activeTab === 'schedules' && <ScheduleView />}
        </div>
      </main>
    </div>
  );
}