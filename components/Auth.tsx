
import React, { useState } from 'react';
import { UserAccount, SubscriptionTier, UserRole, UserStatus } from '../types';

interface AuthProps {
  onLogin: (user: UserAccount) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Database Simulation logic
    const db = JSON.parse(localStorage.getItem('dz_users_db') || '{}');
    
    if (isLogin) {
      const user = db[email];
      if (user && user.password === password) {
        onLogin(user.profile);
      } else {
        alert("Identifiants incorrects ou compte inexistant.");
      }
    } else {
      if (db[email]) {
        alert("Cet email est déjà utilisé.");
        return;
      }
      
      const newProfile: UserAccount = {
        id: Math.random().toString(36).substr(2, 9),
        name: name,
        email: email,
        tier: 'Free',
        role: 'Client',
        status: 'Active',
        credits: 5,
        maxCredits: 5
      };

      db[email] = {
        password: password,
        profile: newProfile,
        shoots: []
      };
      
      localStorage.setItem('dz_users_db', JSON.stringify(db));
      onLogin(newProfile);
    }
  };

  const loginWithGoogle = () => {
    // Simulated Google Auth
    const googleUser: UserAccount = {
      id: 'google_' + Math.random().toString(36).substr(2, 9),
      name: 'Utilisateur Google',
      email: 'user@gmail.com',
      tier: 'Free',
      role: 'Client',
      status: 'Active',
      credits: 5,
      maxCredits: 5
    };
    onLogin(googleUser);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl shadow-indigo-100 overflow-hidden border border-slate-100">
        <div className="p-8 text-center bg-indigo-600">
          <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
             <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M4 5a2 2 0 012-2h8a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 1h6v2H7V6z"/></svg>
          </div>
          <h1 className="text-2xl font-black text-white">DzCreative Studio</h1>
          <p className="text-indigo-100 text-sm mt-1">L'IA au service des agences algériennes</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nom complet</label>
                <input 
                  type="text" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={name} onChange={e => setName(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email professionnel</label>
              <input 
                type="email" required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                value={email} onChange={e => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mot de passe</label>
              <input 
                type="password" required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                value={password} onChange={e => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg hover:bg-indigo-700 transition active:scale-95">
              {isLogin ? 'SE CONNECTER' : 'CRÉER MON COMPTE'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <div className="flex-grow h-px bg-slate-100"></div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">OU</span>
            <div className="flex-grow h-px bg-slate-100"></div>
          </div>

          <button 
            onClick={loginWithGoogle}
            className="w-full py-3 border border-slate-200 rounded-xl flex items-center justify-center gap-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition active:scale-95"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            Continuer avec Google
          </button>

          <p className="mt-8 text-center text-sm text-slate-500">
            {isLogin ? "Pas encore de compte ?" : "Déjà inscrit ?"} 
            <button 
              onClick={() => setIsLogin(!isLogin)} 
              className="ml-1 text-indigo-600 font-bold hover:underline"
            >
              {isLogin ? "S'inscrire" : "Se connecter"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
