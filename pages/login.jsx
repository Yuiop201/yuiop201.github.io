import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useRouter } from 'next/router';

function TI({ label, value, onChange, type='text' }){
  return <label className="block"><div className="text-xs text-neutral-400 mb-1">{label}</div>
    <input className="input" value={value ?? ''} type={type} onChange={e=>onChange(e.target.value)}/></label>
}

export default function Login(){
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [error,setError]=useState('');
  const router = useRouter();

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{
      if(data.session) router.replace('/');
    });
  },[router]);

  async function signIn(){
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if(error){ setError(error.message); return; }
    router.replace('/');
  }

  return (
    <section className="max-w-md mx-auto card">
      <h1 className="text-2xl font-semibold mb-4">Login</h1>
      <div className="space-y-3">
        <TI label="Email" value={email} onChange={setEmail}/>
        <TI label="Password" value={password} onChange={setPassword} type="password"/>
        {error && <div className="text-red-400 text-sm">{error}</div>}
        <div className="flex gap-2">
          <button className="btn" onClick={signIn}>Login</button>
          <button className="btn-ghost" onClick={()=>router.push('/register')}>Create account</button>
        </div>
      </div>
    </section>
  );
}
