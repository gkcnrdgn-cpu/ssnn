
import React, { useState, useMemo, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI } from '@google/genai';
import { CreditCard, Transaction } from './types.ts';

/**
 * STORAGE
 */
const CARDS_KEY = 'kartasistan_cards_v6';
const storage = {
  saveCards: (cards: CreditCard[]) => localStorage.setItem(CARDS_KEY, JSON.stringify(cards)),
  loadCards: (): CreditCard[] => JSON.parse(localStorage.getItem(CARDS_KEY) || '[]'),
};

/**
 * UI COMPONENTS
 */

const CardUI: React.FC<{ card: CreditCard, onAction: (type: 'spend' | 'pay' | 'edit' | 'delete') => void, privacyMode: boolean }> = ({ card, onAction, privacyMode }) => {
  const rem = card.totalLimit - card.usedAmount;
  const usagePerc = (card.usedAmount / card.totalLimit) * 100;
  const format = (v: number) => privacyMode ? '••••' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(v);

  return (
    <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 mb-4 transition-all active:scale-[0.98]">
      <div className="flex justify-between items-start mb-6">
        <div>
          <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg uppercase tracking-wider mb-2 inline-block">
            {card.bank}
          </span>
          <h3 className="text-xl font-black text-slate-900 tracking-tight">{card.cardName}</h3>
        </div>
        <div className="flex gap-1">
          <button onClick={() => onAction('edit')} className="p-2 text-slate-400 hover:text-slate-900">✏️</button>
          <button onClick={() => onAction('delete')} className="p-2 text-red-200 hover:text-red-500">🗑️</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">GÜNCEL BORÇ</p>
          <p className="text-lg font-black text-red-500">{format(card.usedAmount)}</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">MÜSAİT LİMİT</p>
          <p className="text-lg font-black text-emerald-600">{format(rem)}</p>
        </div>
      </div>

      <div className="w-full h-1.5 bg-slate-100 rounded-full mb-6 overflow-hidden">
        <div className={`h-full transition-all duration-700 ${usagePerc > 85 ? 'bg-red-500' : 'bg-indigo-600'}`} style={{ width: `${Math.min(100, usagePerc)}%` }} />
      </div>

      <div className="flex gap-2">
        <button onClick={() => onAction('spend')} className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest active:bg-black transition-colors">Harcama</button>
        <button onClick={() => onAction('pay')} className="flex-1 py-3 bg-emerald-50 text-emerald-700 rounded-xl text-[10px] font-black uppercase tracking-widest active:bg-emerald-100 transition-colors">Ödeme</button>
      </div>
    </div>
  );
};

/**
 * APP MAIN
 */
const App = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'cards' | 'history'>('overview');
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);

  useEffect(() => {
    setCards(storage.loadCards());
  }, []);

  useEffect(() => {
    storage.saveCards(cards);
  }, [cards]);

  const stats = useMemo(() => {
    const totalLimit = cards.reduce((a, b) => a + b.totalLimit, 0);
    const totalUsed = cards.reduce((a, b) => a + b.usedAmount, 0);
    return { totalLimit, totalUsed, remaining: totalLimit - totalUsed };
  }, [cards]);

  const handleAction = (cardId: string, type: string) => {
    if (type === 'delete') {
      if (confirm('Kartı silmek istiyor musunuz?')) setCards(cards.filter(c => c.id !== cardId));
    } else if (type === 'edit') {
      setEditingCard(cards.find(c => c.id === cardId) || null);
      setShowModal(true);
    } else if (type === 'spend' || type === 'pay') {
      const val = prompt(`${type === 'spend' ? 'Harcama' : 'Ödeme'} tutarını girin:`);
      if (val && !isNaN(Number(val))) {
        const amt = type === 'spend' ? Number(val) : -Number(val);
        setCards(cards.map(c => c.id === cardId ? { ...c, usedAmount: c.usedAmount + amt } : c));
      }
    }
  };

  const format = (v: number) => privacyMode ? '••••' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(v);

  return (
    <div className="min-h-screen bg-[#F8F9FD] pb-32">
      {/* App Header */}
      <header className="px-6 pt-8 pb-4 flex justify-between items-center sticky top-0 bg-[#F8F9FD]/80 backdrop-blur-lg z-40">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center text-white text-xs shadow-lg shadow-indigo-200">FA</span>
            FirmaAsistan
          </h1>
        </div>
        <button onClick={() => setPrivacyMode(!privacyMode)} className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center shadow-sm">
          {privacyMode ? '🔓' : '🔒'}
        </button>
      </header>

      <main className="px-6 space-y-6">
        {/* Tab Content: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="bg-indigo-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-indigo-200 relative overflow-hidden">
               <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
               <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-200 mb-2">Toplam Müsait Limit</p>
               <h2 className="text-4xl font-black tracking-tighter mb-8">{format(stats.remaining)}</h2>
               <div className="flex justify-between items-end">
                 <div>
                   <p className="text-[9px] font-black uppercase text-indigo-300">Toplam Borç</p>
                   <p className="font-bold text-lg">{format(stats.totalUsed)}</p>
                 </div>
                 <div className="text-right">
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">📈</div>
                 </div>
               </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Kart Sayısı</p>
                 <p className="text-xl font-black text-slate-900">{cards.length}</p>
               </div>
               <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Kredi Gücü</p>
                 <p className="text-xl font-black text-slate-900">%{cards.length > 0 ? ((stats.remaining / stats.totalLimit) * 100).toFixed(0) : '0'}</p>
               </div>
            </div>

            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">Hızlı İpuçları</h3>
              <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                <div className="min-w-[140px] p-4 bg-orange-50 rounded-2xl border border-orange-100 text-[10px] font-bold text-orange-700">Ödemelere 5 gün kaldı!</div>
                <div className="min-w-[140px] p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-[10px] font-bold text-emerald-700">Limit kullanımınız ideal seviyede.</div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content: CARDS */}
        {activeTab === 'cards' && (
          <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center mb-2">
               <h2 className="text-lg font-black text-slate-900">Kayıtlı Kartlar</h2>
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Excel Modu Aktif</span>
            </div>
            {cards.map(card => (
              <CardUI key={card.id} card={card} privacyMode={privacyMode} onAction={(type) => handleAction(card.id, type)} />
            ))}
            {cards.length === 0 && (
              <div className="py-20 text-center opacity-30 flex flex-col items-center gap-3">
                <span className="text-5xl">💳</span>
                <p className="text-[10px] font-black uppercase tracking-widest">Henüz bir kart tanımlamadınız</p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      <button 
        onClick={() => { setEditingCard(null); setShowModal(true); }}
        className="fixed right-6 bottom-24 w-16 h-16 bg-slate-900 text-white rounded-2xl shadow-2xl flex items-center justify-center text-3xl active:scale-90 transition-transform z-50 shadow-slate-300"
      >
        +
      </button>

      {/* Bottom Tab Bar Nav */}
      <nav className="fixed bottom-0 left-0 right-0 h-20 bg-white/90 backdrop-blur-xl border-t border-slate-100 px-8 flex justify-between items-center z-50 safe-area-bottom">
        <button onClick={() => setActiveTab('overview')} className={`flex flex-col items-center gap-1 ${activeTab === 'overview' ? 'text-indigo-600' : 'text-slate-300'}`}>
          <span className="text-xl">📊</span>
          <span className="text-[9px] font-black uppercase tracking-widest">Özet</span>
        </button>
        <button onClick={() => setActiveTab('cards')} className={`flex flex-col items-center gap-1 ${activeTab === 'cards' ? 'text-indigo-600' : 'text-slate-300'}`}>
          <span className="text-xl">💳</span>
          <span className="text-[9px] font-black uppercase tracking-widest">Kartlar</span>
        </button>
        <button onClick={() => alert('İşlem geçmişi yakında!')} className="flex flex-col items-center gap-1 text-slate-300">
          <span className="text-xl">📝</span>
          <span className="text-[9px] font-black uppercase tracking-widest">İşlemler</span>
        </button>
      </nav>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-md rounded-t-[2.5rem] md:rounded-[2.5rem] p-8 shadow-2xl animate-in slide-in-from-bottom-20 duration-500">
              <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-6 md:hidden"></div>
              <h2 className="text-2xl font-black text-slate-900 mb-8">{editingCard ? 'Kartı Düzenle' : 'Yeni Kart Tanımla'}</h2>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                const cardData = {
                  cardName: d.get('cardName') as string,
                  bank: d.get('bank') as string,
                  totalLimit: Number(d.get('totalLimit')),
                  usedAmount: Number(d.get('usedAmount')) || 0,
                  dueDay: Number(d.get('dueDay'))
                };
                if (editingCard) {
                  setCards(cards.map(c => c.id === editingCard.id ? { ...cardData, id: c.id } as CreditCard : c));
                } else {
                  setCards([...cards, { ...cardData, id: crypto.randomUUID() } as CreditCard]);
                }
                setShowModal(false);
              }} className="space-y-4">
                <input name="cardName" defaultValue={editingCard?.cardName} placeholder="Kart Takma Adı" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-indigo-500 font-bold" required />
                <input name="bank" defaultValue={editingCard?.bank} placeholder="Banka" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-indigo-500 font-bold" required />
                <div className="grid grid-cols-2 gap-4">
                  <input name="totalLimit" type="number" defaultValue={editingCard?.totalLimit} placeholder="Toplam Limit" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-indigo-500 font-bold" required />
                  <input name="usedAmount" type="number" defaultValue={editingCard?.usedAmount} placeholder="Güncel Borç" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-indigo-500 font-bold" />
                </div>
                <input name="dueDay" type="number" min="1" max="31" defaultValue={editingCard?.dueDay || 15} placeholder="Hesap Kesim Günü" className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-indigo-500 font-bold" required />
                
                <div className="flex gap-2 pt-6">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest">İptal</button>
                  <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100">Kaydet</button>
                </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
