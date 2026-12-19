import { useState } from 'react';
import {
  Home, Users, Plus, Wallet, UserRound, Utensils, Car, ShoppingBasket,
  House, Plane, ChevronRight, Bell, X, Check, Search, HandCoins,
  Settings, Receipt, LogOut
} from 'lucide-react';

type Member = { id: string; name: string; initials: string; color: string };
type Expense = {
  id: number; title: string; group: string; category: string; amount: number;
  paidBy: string; date: string; participants: string[];
};

const people: Member[] = [
  { id: 'me', name: 'You', initials: 'JR', color: '#d9e8d8' },
  { id: 'ana', name: 'Ana', initials: 'AM', color: '#f1dfcf' },
  { id: 'miguel', name: 'Miguel', initials: 'MC', color: '#dce3f1' },
  { id: 'bea', name: 'Bea', initials: 'BS', color: '#f0dce7' },
  { id: 'mom', name: 'Mom', initials: 'M', color: '#e8e4d5' },
];

const groups = [
  { name: 'Family', members: ['me', 'ana', 'mom'], amount: 5710, icon: House, tint: 'sage' },
  { name: 'Barkada', members: ['me', 'ana', 'miguel', 'bea'], amount: 960, icon: Users, tint: 'peach' },
  { name: 'Tagaytay trip', members: ['me', 'miguel', 'bea'], amount: 1800, icon: Plane, tint: 'blue' },
];

const initialExpenses: Expense[] = [
  { id: 1, title: 'Dinner at Manam', group: 'Family', category: 'Food', amount: 2450, paidBy: 'me', date: 'Today', participants: ['me', 'ana', 'mom'] },
  { id: 2, title: 'Gas and toll', group: 'Tagaytay trip', category: 'Transport', amount: 1800, paidBy: 'miguel', date: 'Yesterday', participants: ['me', 'miguel', 'bea'] },
  { id: 3, title: 'Weekly groceries', group: 'Family', category: 'Groceries', amount: 3260, paidBy: 'mom', date: 'Dec 16', participants: ['me', 'ana', 'mom'] },
  { id: 4, title: 'Movie tickets', group: 'Barkada', category: 'Food', amount: 960, paidBy: 'ana', date: 'Dec 15', participants: ['me', 'ana', 'miguel', 'bea'] },
];

const money = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const person = (id: string) => people.find(p => p.id === id)!;

function ExpenseRow({ expense, onClick }: { expense: Expense; onClick: () => void }) {
  const Icon = expense.category === 'Food' ? Utensils :
    expense.category === 'Transport' ? Car :
    expense.category === 'Groceries' ? ShoppingBasket : House;

  return (
    <button className="expense-row" onClick={onClick}>
      <span className="expense-icon"><Icon size={19} /></span>
      <span className="expense-info">
        <b>{expense.title}</b>
        <small>{expense.group} · {person(expense.paidBy).name} paid · {expense.date}</small>
      </span>
      <span className="expense-amount">
        <b>{money(expense.amount)}</b><small>{expense.participants.length} people</small>
      </span>
      <ChevronRight size={16} />
    </button>
  );
}

export default function App() {
  const [tab, setTab] = useState('Home');
  const [expenses, setExpenses] = useState(initialExpenses);
  const [showAdd, setShowAdd] = useState(false);
  const [detail, setDetail] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [group, setGroup] = useState('Family');
  const [category, setCategory] = useState('Food');
  const [payer, setPayer] = useState('me');
  const [participants, setParticipants] = useState(['me', 'ana', 'mom']);
  const [split, setSplit] = useState('Equal');
  const [search, setSearch] = useState('');

  const paid = expenses.filter(e => e.paidBy === 'me').reduce((s, e) => s + e.amount, 0);
  const share = expenses.filter(e => e.participants.includes('me')).reduce((s, e) => s + e.amount / e.participants.length, 0);
  const net = paid - share;

  const saveExpense = () => {
    const value = Number(amount);
    if (!title.trim() || !Number.isFinite(value) || value <= 0 || participants.length === 0) return;
    setExpenses([{ id: Date.now(), title: title.trim(), group, category, amount: value, paidBy: payer, date: 'Just now', participants }, ...expenses]);
    setShowAdd(false);
    setTitle(''); setAmount(''); setSplit('Equal');
    setTab('Home');
  };

  const navigation = [
    { label: 'Home', icon: Home }, { label: 'Groups', icon: Users },
    { label: 'Add', icon: Plus }, { label: 'Balances', icon: Wallet },
    { label: 'Profile', icon: UserRound },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">a.</span><span>ambag</span></div>
        <button className="icon-button notification" aria-label="Notifications"><Bell size={19}/><i /></button>
      </header>

      <main className="main-content">
        {tab === 'Home' && <>
          <p className="eyebrow">YOUR SHARED SPACE</p>
          <h1>Good morning, Jorel <span className="spark">✳</span></h1>
          <p className="muted">Here's what's happening with your people.</p>

          <section className="balance-card">
            <div className="balance-top"><span>YOUR NET BALANCE</span><span className="balance-badge">↗ This month</span></div>
            <div className="balance-value">{money(net)}</div>
            <p className="balance-note">{net >= 0 ? 'You are owed by your group' : 'You owe your group'}</p>
            <div className="balance-divider" />
            <div className="balance-stats">
              <div><small>YOU PAID</small><b>{money(paid)}</b></div>
              <div><small>YOUR SHARE</small><b>{money(share)}</b></div>
            </div>
          </section>

          <section className="section">
            <div className="section-heading"><div><p className="eyebrow">YOUR CIRCLES</p><h2>Groups you're in</h2></div><button className="text-button" onClick={() => setTab('Groups')}>See all <ChevronRight size={15}/></button></div>
            <div className="group-scroll">
              {groups.map(g => <button className="group-card" key={g.name} onClick={() => setDetail(g.name)}>
                <span className={`group-icon ${g.tint}`}><g.icon size={20}/></span>
                <b>{g.name}</b><small>{g.members.length} members</small><strong>{money(g.amount)}</strong>
                <span className="avatar-stack">{g.members.slice(0, 3).map(id => <i key={id} style={{ background: person(id).color }}>{person(id).initials}</i>)}</span>
              </button>)}
            </div>
          </section>

          <section className="section">
            <div className="section-heading"><div><p className="eyebrow">KEEP TRACK</p><h2>Recent activity</h2></div><button className="text-button" onClick={() => setTab('Groups')}>View all <ChevronRight size={15}/></button></div>
            <div className="activity-list">{expenses.slice(0, 5).map(e => <ExpenseRow key={e.id} expense={e} onClick={() => setDetail(e.group)} />)}</div>
          </section>
          <button className="floating-add" onClick={() => setShowAdd(true)}><Plus size={20}/> Add expense</button>
        </>}

        {tab === 'Groups' && <>
          <div className="page-heading"><p className="eyebrow">YOUR PEOPLE</p><h1>Your groups</h1><p className="muted">Keep shared plans and expenses together.</p></div>
          <div className="search-field"><Search size={17}/><input placeholder="Search groups" value={search} onChange={e => setSearch(e.target.value)}/></div>
          <div className="group-list">
            {groups.filter(g => g.name.toLowerCase().includes(search.toLowerCase())).map(g => <button className="group-list-row" key={g.name} onClick={() => setDetail(g.name)}>
              <span className={`group-icon ${g.tint}`}><g.icon size={20}/></span><span className="grow"><b>{g.name}</b><small>{g.members.length} members · {money(g.amount)} total</small></span><ChevronRight size={18}/>
            </button>)}
          </div>
          <button className="outline-button" onClick={() => alert('Group creation will be implemented in the next UI pass.')}><Plus size={17}/> Create a group</button>
        </>}

        {tab === 'Balances' && <>
          <div className="page-heading"><p className="eyebrow">SETTLE UP</p><h1>Balances</h1><p className="muted">A clear picture of who owes what.</p></div>
          <div className="balance-summary"><div><small>YOU ARE OWED</small><b className="positive">{money(3850)}</b></div><div><small>YOU OWE</small><b>{money(1240)}</b></div></div>
          <h3 className="subheading">Your group balances</h3>
          {[{id:'ana',desc:'Owes you · Family dinner',value:850,positive:true},{id:'miguel',desc:'You owe · Tagaytay trip',value:1240,positive:false},{id:'mom',desc:'Owes you · Groceries',value:3000,positive:true}].map(x => <div className="person-balance" key={x.id}>
            <span className="avatar" style={{background: person(x.id).color}}>{person(x.id).initials}</span><span className="grow"><b>{person(x.id).name}</b><small>{x.desc}</small></span><span className="amount-column"><b className={x.positive ? 'positive' : ''}>{money(x.value)}</b><small>{x.positive ? 'owes you' : 'you owe'}</small></span>
          </div>)}
          <button className="primary-button full" onClick={() => alert('Settlement recording will be added in a later pass.')}><HandCoins size={18}/> Record a settlement</button>
        </>}

        {tab === 'Profile' && <>
          <div className="page-heading"><p className="eyebrow">YOUR ACCOUNT</p><h1>Profile</h1></div>
          <div className="profile-card"><span className="profile-avatar">JR</span><h2>Jorel Somoza</h2><p>jorel@example.com</p><small>DEMO PROFILE</small></div>
          <div className="settings-list">
            {[{icon: Bell, label: 'Notifications'}, {icon: Receipt, label: 'Expense preferences'}, {icon: Settings, label: 'App settings'}, {icon: LogOut, label: 'Sign out'}].map(item => <button key={item.label} onClick={() => alert(item.label + ' will be available later.')}><item.icon size={19}/><b>{item.label}</b><ChevronRight size={18}/></button>)}
          </div>
        </>}

        {detail && <div className="overlay" onClick={() => setDetail('')}><div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="sheet-heading"><div><p className="eyebrow">GROUP OVERVIEW</p><h2>{detail}</h2></div><button className="icon-button" onClick={() => setDetail('')}><X size={20}/></button></div>
          <div className="detail-total"><small>TOTAL EXPENSES</small><b>{money(expenses.filter(e => e.group === detail).reduce((s, e) => s + e.amount, 0))}</b></div>
          <h3 className="subheading">Recent expenses</h3>
          {expenses.filter(e => e.group === detail).map(e => <ExpenseRow key={e.id} expense={e} onClick={() => {}} />)}
          <h3 className="subheading">Members</h3>
          <div className="member-chips">{(groups.find(g => g.name === detail)?.members ?? []).map(id => <span key={id}>{person(id).initials} · {person(id).name}</span>)}</div>
        </div></div>}

        {showAdd && <div className="overlay" onClick={() => setShowAdd(false)}><div className="sheet add-sheet" onClick={e => e.stopPropagation()}>
          <div className="sheet-heading"><div><p className="eyebrow">SHARE THE COST</p><h2>Add an expense</h2></div><button className="icon-button" onClick={() => setShowAdd(false)}><X size={20}/></button></div>
          <label className="field-label">What was it for?</label><input className="field" placeholder="e.g. Dinner, groceries, gas..." value={title} onChange={e => setTitle(e.target.value)}/>
          <label className="field-label">Amount</label><div className="amount-field"><b>₱</b><input type="number" min="0" step="0.01" inputMode="decimal" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)}/></div>
          <label className="field-label">Group</label><select className="field" value={group} onChange={e => setGroup(e.target.value)}>{groups.map(g => <option key={g.name}>{g.name}</option>)}</select>
          <label className="field-label">Category</label><div className="choice-list">{['Food','Transport','Groceries','Home','Travel','Other'].map(c => <button key={c} className={category === c ? 'chosen' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div>
          <label className="field-label">Paid by</label><div className="choice-list">{people.map(p => <button key={p.id} className={payer === p.id ? 'chosen' : ''} onClick={() => setPayer(p.id)}><i style={{background:p.color}}>{p.initials}</i>{p.name}</button>)}</div>
          <label className="field-label">Who was involved?</label><div className="choice-list">{people.map(p => <button key={p.id} className={participants.includes(p.id) ? 'chosen' : ''} onClick={() => setParticipants(old => old.includes(p.id) ? old.filter(id => id !== p.id) : [...old, p.id])}>{p.name}{participants.includes(p.id) && <Check size={13}/>}</button>)}</div>
          <label className="field-label">Split method</label><div className="split-toggle"><button className={split === 'Equal' ? 'chosen' : ''} onClick={() => setSplit('Equal')}>Split equally</button><button className={split === 'Custom' ? 'chosen' : ''} onClick={() => setSplit('Custom')}>Custom split</button></div>
          <p className="split-hint">{split === 'Equal' ? `${money(Number(amount || 0) / Math.max(1, participants.length))} per person · ${participants.length} participants` : 'Custom amounts will be enabled in the next UI pass.'}</p>
          <button className="primary-button full" disabled={!title.trim() || Number(amount) <= 0 || participants.length === 0} onClick={saveExpense}>Save expense <Check size={17}/></button>
        </div></div>}
      </main>

      <nav className="bottom-nav">{navigation.map(item => <button key={item.label} className={tab === item.label ? 'active' : ''} onClick={() => item.label === 'Add' ? setShowAdd(true) : setTab(item.label)}><item.icon size={21}/><small>{item.label}</small></button>)}</nav>
    </div>
  );
}