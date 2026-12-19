import { useState } from 'react';
import { useAuth } from './auth/AuthProvider';
import {
  Home, Users, Plus, Wallet, UserRound, Utensils, Car, ShoppingBasket,
  House, Plane, ChevronRight, ChevronDown, Bell, X, Check, Search, HandCoins,
  Settings, Receipt, LogOut, ShoppingBag
} from 'lucide-react';

type Member = { id: string; name: string; initials: string; color: string };
type Expense = {
  id: number; title: string; group: string; category: string; amount: number;
  paidBy: string; date: string; participants: string[]; shares: Record<string, number>;
};

const people: Member[] = [
  { id: 'me', name: 'You', initials: 'Y', color: '#d9e8d8' },
];

const groups: { name: string; members: string[]; amount: number; icon: typeof Users; tint: string }[] = [];
const initialExpenses: Expense[] = [];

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

function Dashboard() {
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState('Home');
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [userGroups, setUserGroups] = useState<typeof groups>(groups);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState(['me']);
  const [groupError, setGroupError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [detail, setDetail] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [group, setGroup] = useState('');
  const [groupDropdownOpen, setGroupDropdownOpen] = useState(false);
  const [category, setCategory] = useState('Food');
  const [payer, setPayer] = useState('me');
  const [participants, setParticipants] = useState<string[]>(['me']);
  const [split, setSplit] = useState('Equal');
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [search, setSearch] = useState('');

  const activeGroup = userGroups.find(g => g.name === group);
  const amountCents = Math.round((Number(amount) || 0) * 100);
  const equalCents = participants.length ? Math.floor(amountCents / participants.length) : 0;
  const equalRemainder = participants.length ? amountCents % participants.length : 0;
  const equalShare = (id: string) => {
    const index = participants.indexOf(id);
    return (equalCents + (index >= 0 && index < equalRemainder ? 1 : 0)) / 100;
  };
  const customCents = participants.reduce((sum, id) => sum + Math.round((Number(customShares[id]) || 0) * 100), 0);
  const splitMatches = split === 'Equal' || customCents === amountCents;
  const customValue = (id: string) => Number(customShares[id] || 0);

  const paid = expenses.filter(e => e.paidBy === 'me').reduce((s, e) => s + e.amount, 0);
  const share = expenses.reduce((s, e) => s + (e.shares.me ?? 0), 0);
  const net = paid - share;

  const saveExpense = () => {
    const value = Number(amount);
    if (!title.trim()) { setFormError('Add a description for this expense.'); return; }
    if (!Number.isFinite(value) || value <= 0) { setFormError('Enter an amount greater than zero.'); return; }
    if (!group || !userGroups.some(g => g.name === group)) { setFormError('Create or select a group first.'); return; }
    if (participants.length === 0) { setFormError('Choose at least one participant.'); return; }
    if (split === 'Custom' && customCents !== amountCents) {
      setFormError(`Your split must total ${money(amountCents / 100)}. It currently totals ${money(customCents / 100)}.`);
      return;
    }
    const shares = Object.fromEntries(participants.map(id => [id, split === 'Equal' ? equalShare(id) : Math.round(customValue(id) * 100) / 100]));
    setExpenses([{ id: Date.now(), title: title.trim(), group, category, amount: value, paidBy: payer, date: 'Just now', participants: [...participants], shares }, ...expenses]);
    setShowAdd(false);
    setTitle(''); setAmount(''); setSplit('Equal'); setCustomShares({}); setFormError('');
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
        <div className="brand" aria-label="Ambag"><span className="brand-mark"><span>AM</span><ShoppingBag size={17} strokeWidth={2.4}/></span></div>
        <button className="icon-button notification" aria-label="Notifications"><Bell size={19}/><i /></button>
      </header>

      <main className="main-content">
        {tab === 'Home' && <>
          <p className="eyebrow">YOUR SHARED SPACE</p>
          <h1>Welcome to Ambag <span className="spark">✳</span></h1>
          <p className="muted">Here's what's happening with your people.</p>

          <section className="balance-card">
            <div className="balance-top"><span>YOUR NET BALANCE</span><span className="balance-badge">Your overview</span></div>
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
              {userGroups.map(g => <button className="group-card" key={g.name} onClick={() => setDetail(g.name)}>
                <span className={`group-icon ${g.tint}`}><g.icon size={20}/></span>
                <b>{g.name}</b><small>{g.members.length} members</small><strong>{money(g.amount)}</strong>
                <span className="avatar-stack">{g.members.slice(0, 3).map(id => <i key={id} style={{ background: person(id).color }}>{person(id).initials}</i>)}</span>
              </button>)}
            </div>
          </section>

          <section className="section">
            <div className="section-heading"><div><p className="eyebrow">KEEP TRACK</p><h2>Recent activity</h2></div><button className="text-button" onClick={() => setTab('Groups')}>View all <ChevronRight size={15}/></button></div>
            <div className="activity-list">{expenses.slice(0, 5).map(e => <ExpenseRow key={e.id} expense={e} onClick={() => setDetail(e.group)} />)}{expenses.length === 0 && <p className="empty-state">No expenses yet. Add your first shared expense when you're ready.</p>}</div>
          </section>
          <button className="floating-add" onClick={() => setShowAdd(true)}><Plus size={20}/> Add expense</button>
        </>}

        {tab === 'Groups' && <>
          <div className="page-heading"><p className="eyebrow">YOUR PEOPLE</p><h1>Your groups</h1><p className="muted">Keep shared plans and expenses together.</p></div>
          <div className="search-field"><Search size={17}/><input placeholder="Search groups" value={search} onChange={e => setSearch(e.target.value)}/></div>
          <div className="group-list">
            {userGroups.filter(g => g.name.toLowerCase().includes(search.toLowerCase())).map(g => <button className="group-list-row" key={g.name} onClick={() => setDetail(g.name)}>
              <span className={`group-icon ${g.tint}`}><g.icon size={20}/></span><span className="grow"><b>{g.name}</b><small>{g.members.length} members · {money(g.amount)} total</small></span><ChevronRight size={18}/>
            </button>)}
          </div>
          <button className="outline-button" onClick={() => { setNewGroupName(''); setNewGroupMembers(['me']); setGroupError(''); setShowCreateGroup(true); }}><Plus size={17}/> Create a group</button>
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
          <div className="profile-card"><img className="profile-photo" src={user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ''} alt=""/><h2>{user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Ambag member'}</h2><p>{user?.email}</p><small>GOOGLE ACCOUNT</small></div>
          <div className="settings-list">
            {[{icon: Bell, label: 'Notifications'}, {icon: Receipt, label: 'Expense preferences'}, {icon: Settings, label: 'App settings'}, {icon: LogOut, label: 'Sign out'}].map(item => <button key={item.label} onClick={() => item.label === 'Sign out' ? signOut() : alert('This setting will be available in a later update.')}><item.icon size={19}/><b>{item.label}</b><ChevronRight size={18}/></button>)}
          </div>
        </>}

        {detail && <div className="overlay" onClick={() => setDetail('')}><div className="sheet" onClick={e => e.stopPropagation()}>
          <div className="sheet-heading"><div><p className="eyebrow">GROUP OVERVIEW</p><h2>{detail}</h2></div><button className="icon-button" onClick={() => setDetail('')}><X size={20}/></button></div>
          <div className="detail-total"><small>TOTAL EXPENSES</small><b>{money(expenses.filter(e => e.group === detail).reduce((s, e) => s + e.amount, 0))}</b></div>
          <h3 className="subheading">Recent expenses</h3>
          {expenses.filter(e => e.group === detail).map(e => <ExpenseRow key={e.id} expense={e} onClick={() => {}} />)}
          <h3 className="subheading">Members</h3>
          <div className="member-chips">{(userGroups.find(g => g.name === detail)?.members ?? []).map(id => <span key={id}>{person(id).initials} · {person(id).name}</span>)}</div>
        </div></div>}

        {showAdd && <div className="overlay" onClick={() => setShowAdd(false)}><div className="sheet add-sheet" onClick={e => e.stopPropagation()}>
          <div className="sheet-heading"><div><p className="eyebrow">SHARE THE COST</p><h2>Add an expense</h2></div><button className="icon-button" onClick={() => { setShowAdd(false); setFormError(''); }}><X size={20}/></button></div>
          <label className="field-label">What was it for?</label><input className="field" placeholder="e.g. Dinner, groceries, gas..." value={title} onChange={e => { setTitle(e.target.value); setFormError(''); }}/>
          <label className="field-label">Amount</label><div className="amount-field"><b>₱</b><input type="number" min="0" step="0.01" inputMode="decimal" placeholder="0.00" value={amount} onChange={e => { setAmount(e.target.value); setFormError(''); }}/></div>
          <label className="field-label">Group</label>{userGroups.length ? <div className="custom-select-wrap">
            <button type="button" className={`custom-select-trigger ${groupDropdownOpen ? 'is-open' : ''}`} aria-haspopup="listbox" aria-expanded={groupDropdownOpen} onClick={() => setGroupDropdownOpen(open => !open)}>
              <span>{group || 'Choose a group'}</span><ChevronDown size={17} className={groupDropdownOpen ? 'chevron-rotated' : ''}/>
            </button>
            {groupDropdownOpen && <div className="custom-select-menu" role="listbox" aria-label="Choose a group">
              {userGroups.map(g => <button type="button" role="option" aria-selected={group === g.name} className={`custom-select-option ${group === g.name ? 'selected' : ''}`} key={g.name} onClick={() => { setGroup(g.name); setParticipants(g.members); setCustomShares({}); setFormError(''); setGroupDropdownOpen(false); }}>
                <span>{g.name}</span>{group === g.name && <Check size={16}/>}
              </button>)}
            </div>}
          </div> : <button type="button" className="outline-button" onClick={() => { setShowAdd(false); setGroupDropdownOpen(false); setShowCreateGroup(true); }}>Create your first group</button>}
          <label className="field-label">Category</label><div className="choice-list">{['Food','Transport','Groceries','Home','Travel','Other'].map(c => <button key={c} className={category === c ? 'chosen' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div>
          <label className="field-label">Paid by</label><div className="choice-list">{people.map(p => <button key={p.id} className={payer === p.id ? 'chosen' : ''} onClick={() => setPayer(p.id)}><i style={{background:p.color}}>{p.initials}</i>{p.name}</button>)}</div>
          <label className="field-label">Who was involved?</label><div className="choice-list">{people.filter(p => activeGroup?.members.includes(p.id)).map(p => <button key={p.id} className={participants.includes(p.id) ? 'chosen' : ''} onClick={() => { setParticipants(old => old.includes(p.id) ? old.filter(id => id !== p.id) : [...old, p.id]); setCustomShares(old => { const next = { ...old }; delete next[p.id]; return next; }); setFormError(''); }}>{p.name}{participants.includes(p.id) && <Check size={13}/>}</button>)}</div>
          <label className="field-label">Split method</label><div className="split-toggle"><button className={split === 'Equal' ? 'chosen' : ''} onClick={() => { setSplit('Equal'); setFormError(''); }}>Split equally</button><button className={split === 'Custom' ? 'chosen' : ''} onClick={() => { setSplit('Custom'); setFormError(''); }}>Custom split</button></div>
          {split === 'Equal' ? <div className="split-breakdown">
            {participants.map(id => <div className="split-person" key={id}><span>{person(id).initials}</span><b>{person(id).name}</b><strong>{money(equalShare(id))}</strong></div>)}
            <p className="split-hint">Split evenly · Any leftover cents are distributed fairly.</p>
          </div> : <div className="custom-breakdown">
            {participants.map(id => <label className="custom-share-row" key={id}><span className="custom-person"><i style={{background: person(id).color}}>{person(id).initials}</i>{person(id).name}</span><span className="custom-money"><b>₱</b><input aria-label={`${person(id).name} share`} type="number" min="0" step="0.01" inputMode="decimal" placeholder="0.00" value={customShares[id] ?? ''} onChange={e => { setCustomShares(old => ({ ...old, [id]: e.target.value })); setFormError(''); }} /></span></label>)}
            <div className="custom-total"><span>Assigned total</span><b className={customCents === amountCents ? 'total-valid' : 'total-invalid'}>{money(customCents / 100)} / {money(amountCents / 100)}</b></div>
            <p className="split-hint">{customCents === amountCents ? 'Perfect! Your custom split matches the expense.' : `Remaining: ${money((amountCents - customCents) / 100)}`}</p>
          </div>}
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <button className="primary-button full" disabled={!title.trim() || amountCents <= 0 || participants.length === 0 || !splitMatches} onClick={saveExpense}>Save expense <Check size={17}/></button>
        </div></div>}
      </main>


      {showCreateGroup && <div className="overlay" onClick={() => setShowCreateGroup(false)}><div className="sheet create-group-sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-heading"><div><p className="eyebrow">START A CIRCLE</p><h2>Create a group</h2></div><button className="icon-button" onClick={() => setShowCreateGroup(false)}><X size={20}/></button></div>
        <label className="field-label">Group name</label>
        <input className="field" autoFocus maxLength={40} placeholder="e.g. Weekend trip, Roommates..." value={newGroupName} onChange={e => { setNewGroupName(e.target.value); setGroupError(''); }} />
        <p className="group-name-hint">Choose any name that makes sense to your group. Use it for trips, family expenses, shared bills, or anything else.</p>
        <label className="field-label">Add members</label>
        <div className="choice-list">{people.map(p => <button key={p.id} className={newGroupMembers.includes(p.id) ? 'chosen' : ''} onClick={() => { setNewGroupMembers(old => old.includes(p.id) ? old.filter(id => id !== p.id) : [...old, p.id]); setGroupError(''); }}><i style={{background:p.color}}>{p.initials}</i>{p.name}{newGroupMembers.includes(p.id) && <Check size={13}/>}</button>)}</div>
        {groupError && <p className="form-error" role="alert">{groupError}</p>}
        <button className="primary-button full" disabled={!newGroupName.trim() || newGroupMembers.length === 0} onClick={() => {
          const name = newGroupName.trim();
          if (!name) { setGroupError('Enter a name for your group.'); return; }
          if (userGroups.some(g => g.name.toLowerCase() === name.toLowerCase())) { setGroupError('A group with that name already exists. Try another name.'); return; }
          const created = { name, members: [...newGroupMembers], amount: 0, icon: Users, tint: 'sage' };
          setUserGroups(old => [...old, created]);
          setGroup(name);
          setParticipants([...newGroupMembers]);
          setShowCreateGroup(false);
          setTab('Groups');
        }}>Create group <Check size={17}/></button>
      </div></div>}

      <nav className="bottom-nav">{navigation.map(item => <button key={item.label} className={tab === item.label ? 'active' : ''} onClick={() => item.label === 'Add' ? setShowAdd(true) : setTab(item.label)}><item.icon size={21}/><small>{item.label}</small></button>)}</nav>
    </div>
  );
}

export default function App() {
  const { user, loading, signInWithGoogle, error } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    await signInWithGoogle();
    setSigningIn(false);
  };
  if (loading) return <div className="auth-screen"><div className="auth-card"><div className="auth-logo">AM <span>▱</span></div><p>Preparing your shared space…</p></div></div>;
  if (!user) return <div className="auth-screen"><div className="auth-card"><div className="auth-logo">AM <span>▱</span></div><p className="eyebrow">YOUR SHARED SPACE</p><h1>Share life. Split fairly.</h1><p className="auth-copy">Keep group expenses, shared plans, and balances together with your people.</p><button className="google-signin" onClick={handleGoogleSignIn} disabled={signingIn}><span className="google-g">G</span>{signingIn ? 'Connecting to Google…' : 'Continue with Google'}</button>{error && <p className="form-error">{error}</p>}<small className="auth-terms">By continuing, you agree to use Ambag respectfully with your group.</small></div></div>;
  return <Dashboard />;
}
