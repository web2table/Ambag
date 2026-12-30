import { useEffect, useRef, useState } from 'react';
import { useAuth } from './auth/AuthProvider';
import { supabase } from './auth/AuthProvider';
import {
  Home, Users, Plus, Wallet, UserRound, Utensils, Car, ShoppingBasket,
  House, Plane, ChevronRight, ChevronDown, Bell, X, Check, Search, HandCoins,
  Settings, Receipt, LogOut, ShoppingBag, Copy, Trash2
} from 'lucide-react';

type Member = { id: string; name: string; initials: string; color: string };
type Group = { id: string; name: string; members: string[]; amount: number; icon: typeof Users; tint: string };
type Expense = {
  id: string; groupId: string; title: string; group: string; category: string; amount: number;
  paidBy: string; date: string; participants: string[]; shares: Record<string, number>; createdBy: string; notes?: string | null;
};

const people: Member[] = [
  { id: 'me', name: 'You', initials: 'Y', color: '#d9e8d8' },
];

const initialGroups: Group[] = [];

const money = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const person = (id: string) => people.find(p => p.id === id) ?? { id, name: 'Member', initials: 'M', color: '#d9e8d8' };

function StyledDropdown({ value, onChange, options, placeholder }: { value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<any>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = options.find(option => option.value === value);
  const toggleMenu = () => {
    if (open) { setOpen(false); return; }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuHeight = Math.min(210, options.length * 43 + 10);
      const spaceBelow = window.innerHeight - rect.bottom;
      const top = spaceBelow >= menuHeight + 8 || rect.top < menuHeight + 12
        ? rect.bottom + 6
        : rect.top - menuHeight - 6;
      setMenuStyle({ position: 'fixed', left: rect.left, top, width: rect.width, maxHeight: menuHeight, zIndex: 1000 });
    }
    setOpen(true);
  };
  return <div className="custom-select-wrap">
    <button ref={triggerRef} type="button" className={`custom-select-trigger ${open ? 'is-open' : ''}`} aria-haspopup="listbox" aria-expanded={open} onClick={toggleMenu}>
      <span>{selected?.label ?? placeholder ?? 'Choose an option'}</span>
      <ChevronDown size={17} className={open ? 'chevron-rotated' : ''}/>
    </button>
    {open && <div className="custom-select-menu" style={menuStyle} role="listbox">
      {options.length ? options.map(option => <button type="button" role="option" aria-selected={value === option.value} key={option.value} className={`custom-select-option ${value === option.value ? 'selected' : ''}`} onClick={() => { onChange(option.value); setOpen(false); }}>
        <span>{option.label}</span>{value === option.value && <Check size={16}/>}
      </button>) : <p className="custom-select-empty">No group members available</p>}
    </div>}
  </div>;
}

function ExpenseRow({ expense, onClick, getPersonName, canEdit }: { expense: Expense; onClick: () => void; getPersonName: (id: string) => string; canEdit: boolean }) {
  const Icon = expense.category === 'Food' ? Utensils :
    expense.category === 'Transport' ? Car :
    expense.category === 'Groceries' ? ShoppingBasket : House;

  return (
    <button className="expense-row" onClick={onClick}>
      <span className="expense-icon"><Icon size={19} /></span>
      <span className="expense-info">
        <b>{expense.title}</b>
        <small>{expense.group} · {getPersonName(expense.paidBy)} paid · {expense.date}</small>
      </span>
      <span className="expense-amount">
        <b>{money(expense.amount)}</b><small>{expense.participants.length} people</small>
      </span>
      {canEdit ? <span className="expense-edit-label">Details · Edit</span> : <ChevronRight size={16} />}
    </button>
  );
}

function Dashboard() {
  const { user, signOut } = useAuth();
  const userId = user?.id ?? '';
  const [tab, setTab] = useState('Home');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [userGroups, setUserGroups] = useState<Group[]>(initialGroups);
  const [memberDirectory, setMemberDirectory] = useState<Member[]>(people);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState(['me']);
  const [groupError, setGroupError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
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
  const [groupMembers, setGroupMembers] = useState<{id:string;name:string;email:string;role:string;avatar:string}[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteNotice, setInviteNotice] = useState('');
  const [groupSettlements, setGroupSettlements] = useState<any[]>([]);
  const [groupNetBalances, setGroupNetBalances] = useState<Record<string, number>>({});
  const [groupPairBalances, setGroupPairBalances] = useState<Record<string, number>>({});
  const [realtimeRefresh, setRealtimeRefresh] = useState(0);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentPayee, setPaymentPayee] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('GCash');
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [removeMemberBusyId, setRemoveMemberBusyId] = useState('');
  const [leaveGroupBusy, setLeaveGroupBusy] = useState(false);
  const [personalBalances, setPersonalBalances] = useState<{groupId:string;groupName:string;counterpartyId:string;counterpartyName:string;direction:'owed'|'owes';amount:number}[]>([]);
  const [personalBalancesError, setPersonalBalancesError] = useState('');
  const [selectedPersonalBalance, setSelectedPersonalBalance] = useState<{groupId:string;groupName:string;counterpartyId:string;counterpartyName:string;direction:'owed'|'owes';amount:number} | null>(null);
  const [balanceDetailSettlements, setBalanceDetailSettlements] = useState<any[]>([]);
  const [balanceDetailLoading, setBalanceDetailLoading] = useState(false);
  const [incomingPayments, setIncomingPayments] = useState<any[]>([]);
  const [incomingPaymentBusyId, setIncomingPaymentBusyId] = useState('');

  useEffect(() => {
    let active = true;
    const loadIncomingPayments = async () => {
      if (!userId || userGroups.length === 0) { setIncomingPayments([]); return; }
      const groupIds = userGroups.map(g => g.id);
      const { data, error } = await supabase.from('settlements')
        .select('id, group_id, payer_id, payee_id, amount, status, payment_method, note, created_at')
        .in('group_id', groupIds).eq('payee_id', userId).eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) { setPaymentError(error.message); return; }
      const payerIds = [...new Set((data ?? []).map((p:any) => p.payer_id))];
      const { data: profiles } = payerIds.length
        ? await supabase.from('profiles').select('id, display_name, email').in('id', payerIds)
        : { data: [] as any[] };
      if (!active) return;
      const profileMap = new Map((profiles ?? []).map((p:any) => [p.id, p]));
      setIncomingPayments((data ?? []).map((p:any) => {
        const profile:any = profileMap.get(p.payer_id);
        return { ...p, payerName: profile?.display_name || profile?.email?.split('@')[0] || 'A group member',
          groupName: userGroups.find(g => g.id === p.group_id)?.name || 'Group' };
      }));
    };
    void loadIncomingPayments();
    return () => { active = false; };
  }, [userId, userGroups, realtimeRefresh]);

  useEffect(() => {
    let active = true;
    const loadPersonalBalances = async () => {
      setPersonalBalancesError('');
      if (!userId || userGroups.length === 0) { setPersonalBalances([]); return; }
      const groupIds = userGroups.map(g => g.id);
      const { data: expenseRows, error: expenseError } = await supabase
        .from('expenses').select('id, group_id, paid_by').in('group_id', groupIds);
      if (!active) return;
      if (expenseError) { setPersonalBalancesError(expenseError.message); return; }
      const ids = (expenseRows ?? []).map((e:any) => e.id);
      const [{ data: splits, error: splitError }, { data: payments, error: paymentError }] = await Promise.all([
        ids.length ? supabase.from('expense_splits').select('expense_id, group_id, user_id, share_amount').in('expense_id', ids) : Promise.resolve({data:[],error:null} as any),
        supabase.from('settlements').select('group_id, payer_id, payee_id, amount, status').in('group_id', groupIds)
      ]);
      if (!active) return;
      if (splitError || paymentError) { setPersonalBalancesError(splitError?.message || paymentError?.message || 'Unable to load balances.'); return; }
      const expenseMap = new Map((expenseRows ?? []).map((e:any) => [e.id, e]));
      const pairAmounts = new Map<string, number>();
      const addPair = (groupId:string, debtor:string, creditor:string, amount:number) => {
        if (!debtor || !creditor || debtor === creditor || !Number.isFinite(amount) || amount <= 0) return;
        const key = [groupId, debtor, creditor].join('|');
        pairAmounts.set(key, (pairAmounts.get(key) ?? 0) + amount);
      };
      for (const splitRow of splits ?? []) {
        const expense:any = expenseMap.get(splitRow.expense_id);
        if (expense && splitRow.user_id !== expense.paid_by) addPair(expense.group_id, splitRow.user_id, expense.paid_by, Number(splitRow.share_amount));
      }
      for (const payment of payments ?? []) {
        if (payment.status === 'confirmed') {
          const key = [payment.group_id, payment.payer_id, payment.payee_id].join('|');
          pairAmounts.set(key, Math.max(0, (pairAmounts.get(key) ?? 0) - Number(payment.amount)));
        }
      }
      const groupNames = new Map(userGroups.map(g => [g.id, g.name]));
      const peopleIds = new Set<string>();
      const rows:{groupId:string;groupName:string;counterpartyId:string;counterpartyName:string;direction:'owed'|'owes';amount:number}[] = [];
      const processed = new Set<string>();
      for (const [key, amount] of pairAmounts) {
        const [groupId, debtor, creditor] = key.split('|');
        if (processed.has(key)) continue;
        const reverseKey = [groupId, creditor, debtor].join('|');
        const reverse = pairAmounts.get(reverseKey) ?? 0;
        processed.add(key); processed.add(reverseKey);
        const net = amount - reverse;
        if (Math.abs(net) < 0.005 || (debtor !== userId && creditor !== userId)) continue;
        const counterpartyId = debtor === userId ? creditor : debtor;
        peopleIds.add(counterpartyId);
        rows.push({
          groupId, groupName: groupNames.get(groupId) ?? 'Group',
          counterpartyId, counterpartyName: '',
          direction: debtor === userId ? 'owed' : 'owes',
          amount: Math.abs(net)
        });
      }
      const { data: profiles, error: profilesError } = peopleIds.size
        ? await supabase.from('profiles').select('id, display_name, email').in('id', [...peopleIds])
        : {data:[],error:null};
      if (!active) return;
      if (profilesError) { setPersonalBalancesError(profilesError.message); return; }
      const profileMap = new Map((profiles ?? []).map((p:any) => [p.id, p]));
      for (const row of rows) {
        const p:any = profileMap.get(row.counterpartyId);
        row.counterpartyName = p?.display_name || p?.email?.split('@')[0] || 'Ambag member';
      }
      setPersonalBalances(rows.sort((a,b) => a.groupName.localeCompare(b.groupName) || a.counterpartyName.localeCompare(b.counterpartyName)));
    };
    void loadPersonalBalances();
    return () => { active = false; };
  }, [userId, userGroups, realtimeRefresh]);

  useEffect(() => {
    let active = true;
    const selected = selectedPersonalBalance;
    if (!selected) {
      setBalanceDetailSettlements([]);
      setBalanceDetailLoading(false);
      return;
    }
    const debtorId = selected.direction === 'owes' ? selected.counterpartyId : userId;
    const creditorId = selected.direction === 'owes' ? userId : selected.counterpartyId;
    setBalanceDetailLoading(true);
    void (async () => {
      const { data, error } = await supabase.from('settlements')
        .select('id, payer_id, payee_id, amount, status, payment_method, note, created_at, confirmed_at')
        .eq('group_id', selected.groupId)
        .eq('status', 'confirmed')
        .or(`and(payer_id.eq.${debtorId},payee_id.eq.${creditorId}),and(payer_id.eq.${creditorId},payee_id.eq.${debtorId})`)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) {
        setPersonalBalancesError(error.message);
        setBalanceDetailSettlements([]);
      } else {
        setBalanceDetailSettlements(data ?? []);
      }
      setBalanceDetailLoading(false);
    })();
    return () => { active = false; };
  }, [selectedPersonalBalance, userId, realtimeRefresh]);

  useEffect(() => {
    if (tab !== 'Balances' || userGroups.length === 0) return;
    const channels = userGroups.map(g => supabase.channel(`personal-balances-${g.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `group_id=eq.${g.id}` }, () => setRealtimeRefresh(v => v + 1))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expense_splits', filter: `group_id=eq.${g.id}` }, () => setRealtimeRefresh(v => v + 1))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements', filter: `group_id=eq.${g.id}` }, () => setRealtimeRefresh(v => v + 1))
      .subscribe());
    return () => { channels.forEach(channel => { void supabase.removeChannel(channel); }); };
  }, [tab, userGroups]);

  const activeGroup = userGroups.find(g => g.name === group);
  const person = (id: string) => memberDirectory.find(p => p.id === id) ?? (id === 'me' ? people[0] : { id, name: 'Member', initials: 'M', color: '#d9e8d8' });
  const activeGroupPeople = (activeGroup?.members ?? []).map(id => person(id));

  useEffect(() => {
    let active = true;
    const selected = userGroups.find(g => g.name === detail);
    if (!selected) { setGroupMembers([]); return; }
    void (async () => {
      setInviteError('');
      const { data: memberships, error: memberError } = await supabase
        .from('group_members').select('user_id, role').eq('group_id', selected.id);
      if (!active) return;
      if (memberError) { setInviteError(memberError.message); return; }
      const memberIds = (memberships ?? []).map((row:any) => row.user_id);
      if (!memberIds.length) { setGroupMembers([]); return; }
      // profiles reference auth.users, not group_members, so fetch profiles separately.
      const { data: profiles, error: profileError } = await supabase
        .from('profiles').select('id, display_name, email, avatar_url').in('id', memberIds);
      if (!active) return;
      if (profileError) { setInviteError(profileError.message); return; }
      const profileById = new Map((profiles ?? []).map((p:any) => [p.id, p]));
      setGroupMembers((memberships ?? []).map((row:any) => {
        const profile:any = profileById.get(row.user_id);
        return { id: row.user_id, name: profile?.display_name || profile?.email?.split('@')[0] || 'Ambag member', email: profile?.email || '', role: row.role, avatar: profile?.avatar_url || '' };
      }));
      const { data: payments, error: paymentsError } = await supabase
        .from('settlements').select('id, payer_id, payee_id, amount, status, payment_method, note, created_at, confirmed_at')
        .eq('group_id', selected.id).order('created_at', { ascending: false });
      if (!active) return;
      if (paymentsError) { setPaymentError(paymentsError.message); return; }
      setGroupSettlements(payments ?? []);
      // Fetch expenses and splits separately to avoid ambiguous group_id joins.
      const { data: expenseRows, error: balanceError } = await supabase
        .from('expenses').select('id, paid_by').eq('group_id', selected.id);
      if (!active) return;
      if (balanceError) { setPaymentError(balanceError.message); return; }
      const expenseIds = (expenseRows ?? []).map((e:any) => e.id);
      const { data: splitRows, error: splitLoadError } = expenseIds.length
        ? await supabase.from('expense_splits').select('expense_id, user_id, share_amount').in('expense_id', expenseIds)
        : { data: [], error: null };
      if (!active) return;
      if (splitLoadError) { setPaymentError(splitLoadError.message); return; }
      const payerByExpense = new Map((expenseRows ?? []).map((e:any) => [e.id, e.paid_by]));
      const net: Record<string, number> = {};
      const pairs: Record<string, number> = {};
      for (const share of splitRows ?? []) {
        const expensePayer = payerByExpense.get(share.expense_id);
        if (!expensePayer || share.user_id === expensePayer) continue;
        const value = Number(share.share_amount);
        net[share.user_id] = (net[share.user_id] ?? 0) - value;
        net[expensePayer] = (net[expensePayer] ?? 0) + value;
        const key = `${share.user_id}->${expensePayer}`;
        pairs[key] = (pairs[key] ?? 0) + value;
      }
      for (const payment of payments ?? []) {
        if (payment.status !== 'confirmed') continue;
        const value = Number(payment.amount);
        net[payment.payer_id] = (net[payment.payer_id] ?? 0) + value;
        net[payment.payee_id] = (net[payment.payee_id] ?? 0) - value;
        const key = `${payment.payer_id}->${payment.payee_id}`;
        pairs[key] = Math.max(0, (pairs[key] ?? 0) - value);
      }
      setGroupNetBalances(net);
      setGroupPairBalances(pairs);
    })();
    return () => { active = false; };
  }, [detail, userGroups, realtimeRefresh]);

  // Keep the open group's members, expenses, splits, and confirmed repayments in sync
  // across every signed-in device without requiring a manual refresh.
  useEffect(() => {
    const selected = userGroups.find(g => g.name === detail);
    if (!selected) return;
    const channel = supabase
      .channel(`group-live-${selected.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `group_id=eq.${selected.id}` }, () => setRealtimeRefresh(v => v + 1))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expense_splits', filter: `group_id=eq.${selected.id}` }, () => setRealtimeRefresh(v => v + 1))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements', filter: `group_id=eq.${selected.id}` }, () => setRealtimeRefresh(v => v + 1))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members', filter: `group_id=eq.${selected.id}` }, () => setRealtimeRefresh(v => v + 1))
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [detail, userGroups]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('invite');
    if (!token || !userId) return;
    let active = true;
    void (async () => {
      const {data,error} = await supabase.rpc('accept_group_invitation',{p_token:token}).single();
      window.history.replaceState({},'',window.location.pathname + window.location.hash);
      if (!active) return;
      if (error) { setDataError(error.message); return; }
      const accepted = data as unknown as {group_id:string;group_name:string};
      setDataError('');
      setInviteNotice(`You joined ${accepted.group_name}!`);
      setTab('Groups');
      const {data:membership, error:membershipError} = await supabase.from('group_members').select('group_id').eq('user_id',userId);
      if (membershipError) { setDataError(membershipError.message); return; }
      const ids = [...new Set((membership ?? []).map((row:any) => row.group_id).filter(Boolean))];
      const {data:groups, error:groupsError} = ids.length
        ? await supabase.from('groups').select('id,name').in('id',ids)
        : {data:[],error:null};
      if (groupsError) { setDataError(groupsError.message); return; }
      const loaded = (groups ?? []).map((g:any) => ({id:g.id,name:g.name,members:['me'],amount:0,icon:Users,tint:'sage'}));
      setUserGroups(loaded);
    })();
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setDataLoading(true); setDataError('');
      const { data: memberships, error: membershipError } = await supabase
        .from('group_members').select('group_id, role').eq('user_id', userId);
      if (membershipError) { if (active) { setDataError(membershipError.message); setDataLoading(false); } return; }
      const memberGroupIds = [...new Set((memberships ?? []).map((row:any) => row.group_id).filter(Boolean))];
      const { data: groupRows, error: groupsError } = memberGroupIds.length
        ? await supabase.from('groups').select('id, name').in('id', memberGroupIds)
        : { data: [], error: null };
      if (groupsError) { if (active) { setDataError(groupsError.message); setDataLoading(false); } return; }
      const groupById = new Map((groupRows ?? []).map((g:any) => [g.id, g]));
      const { data: allMemberships, error: allMembersError } = memberGroupIds.length
        ? await supabase.from('group_members').select('group_id, user_id').in('group_id', memberGroupIds)
        : { data: [], error: null };
      if (allMembersError) { if (active) { setDataError(allMembersError.message); setDataLoading(false); } return; }
      const allMemberIds = [...new Set((allMemberships ?? []).map((m:any) => m.user_id))];
      const { data: memberProfiles, error: profilesError } = allMemberIds.length
        ? await supabase.from('profiles').select('id, display_name, email, avatar_url').in('id', allMemberIds)
        : { data: [], error: null };
      if (profilesError) { if (active) { setDataError(profilesError.message); setDataLoading(false); } return; }
      const profileById = new Map((memberProfiles ?? []).map((p:any) => [p.id, p]));
      const directory: Member[] = allMemberIds.map(id => {
        const profile:any = profileById.get(id);
        const isMe = id === userId;
        const name = isMe ? 'You' : (profile?.display_name || profile?.email?.split('@')[0] || 'Ambag member');
        return { id: isMe ? 'me' : id, name, initials: name.slice(0,1).toUpperCase(), color: isMe ? '#d9e8d8' : '#e5e9df' };
      });
      const memberIdsByGroup = new Map<string, string[]>();
      for (const membership of allMemberships ?? []) {
        const list = memberIdsByGroup.get(membership.group_id) ?? [];
        list.push(membership.user_id === userId ? 'me' : membership.user_id);
        memberIdsByGroup.set(membership.group_id, list);
      }
      const loadedGroups = memberGroupIds.flatMap(id => {
        const g:any = groupById.get(id);
        return g ? [{ id: g.id, name: g.name, members: memberIdsByGroup.get(id) ?? [], amount: 0, icon: Users, tint: 'sage' }] : [];
      });
      if (active) { setMemberDirectory(directory); setUserGroups(loadedGroups); }
      if (!loadedGroups.length) { if (active) { setExpenses([]); setDataLoading(false); } return; }
      const ids = loadedGroups.map(g => g.id);
      const { data: rows, error: expenseError } = await supabase.from('expenses')
        .select('id, group_id, title, notes, category, amount, paid_by, expense_date, created_by')
        .in('group_id', ids).order('expense_date', { ascending: false });
      if (expenseError) { if (active) { setDataError(expenseError.message); setDataLoading(false); } return; }
      const expenseIds = (rows ?? []).map((row:any) => row.id);
      const { data: splitRows, error: splitError } = expenseIds.length
        ? await supabase.from('expense_splits').select('expense_id, user_id, share_amount').in('expense_id', expenseIds)
        : { data: [], error: null };
      if (splitError) { if (active) { setDataError(splitError.message); setDataLoading(false); } return; }
      const splitsByExpense = new Map<string, any[]>();
      for (const splitRow of splitRows ?? []) {
        const list = splitsByExpense.get(splitRow.expense_id) ?? [];
        list.push(splitRow); splitsByExpense.set(splitRow.expense_id, list);
      }
      const loadedExpenses: Expense[] = (rows ?? []).map((row: any) => {
        const splits = splitsByExpense.get(row.id) ?? [];
        const mySplit = splits.find((s: any) => s.user_id === userId);
        const shares: Record<string, number> = Object.fromEntries(splits.map((s:any) => [s.user_id === userId ? 'me' : s.user_id, Number(s.share_amount)]));
        return { id: row.id, groupId: row.group_id, title: row.title, group: groupById.get(row.group_id)?.name ?? 'Group', category: row.category ?? 'Other', amount: Number(row.amount), paidBy: row.paid_by === userId ? 'me' : row.paid_by, date: row.expense_date, participants: splits.map((s: any) => s.user_id === userId ? 'me' : s.user_id), shares, createdBy: row.created_by, notes: row.notes ?? null };
      });
      if (active) {
        setExpenses(loadedExpenses);
        setUserGroups(old => old.map(g => ({ ...g, amount: loadedExpenses.filter(e => e.groupId === g.id).reduce((sum, e) => sum + e.amount, 0) })));
        setDataLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, [userId]);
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

  const saveExpense = () => {
    const value = Number(amount);
    if (!title.trim()) { setFormError('Add a description for this expense.'); return; }
    if (!Number.isFinite(value) || value <= 0) { setFormError('Enter an amount greater than zero.'); return; }
    if (!group || !userGroups.some(g => g.name === group)) { setFormError('Create or select a group first.'); return; }
    if (!participants.length) { setFormError('Choose at least one participant.'); return; }
    if (split === 'Custom' && customCents !== amountCents) { setFormError('Your split must equal the expense amount.'); return; }
    const shares = Object.fromEntries(participants.map(id => [id, split === 'Equal' ? equalShare(id) : Math.round(customValue(id) * 100) / 100]));
    const selectedGroup = userGroups.find(g => g.name === group);
    if (!selectedGroup) { setFormError('Choose a valid group.'); return; }
    setFormError('');
    void (async () => {
      if (editingExpenseId) {
        const { error } = await supabase.rpc('update_group_expense', { p_expense_id: editingExpenseId, p_title: title.trim(), p_amount: value, p_category: category, p_paid_by: payer === 'me' ? userId : payer, p_user_ids: participants.map(id => id === 'me' ? userId : id), p_share_amounts: participants.map(id => shares[id]) });
        if (error) { setFormError(error.message); return; }
        setExpenses(old => old.map(e => e.id === editingExpenseId ? { ...e, title: title.trim(), amount: value, category, paidBy: payer, participants: [...participants], shares } : e));
        setUserGroups(old => old.map(g => g.id === selectedGroup.id ? { ...g, amount: expenses.filter(e => e.groupId === g.id && e.id !== editingExpenseId).reduce((sum,e) => sum + e.amount,0) + value } : g));
        setEditingExpenseId(null); setShowAdd(false); setTitle(''); setAmount(''); setSplit('Equal'); setCustomShares({}); setFormError(''); setRealtimeRefresh(v => v + 1); return;
      }
      const { data: saved, error: saveError } = await supabase.from('expenses').insert({ group_id: selectedGroup.id, title: title.trim(), amount: value, currency: 'PHP', category, paid_by: payer === 'me' ? userId : payer, created_by: userId, expense_date: new Date().toISOString().slice(0, 10) }).select('id').single();
      if (saveError || !saved) { setFormError(saveError?.message ?? 'Could not save this expense.'); return; }
      const splitRows = participants.map(id => ({ expense_id: saved.id, group_id: selectedGroup.id, user_id: id === 'me' ? userId : id, share_amount: shares[id] }));
      const { error: splitError } = await supabase.from('expense_splits').insert(splitRows);
      if (splitError) { await supabase.from('expenses').delete().eq('id', saved.id); setFormError('Expense could not be completed: ' + splitError.message); return; }
      const created: Expense = { id: saved.id, groupId: selectedGroup.id, title: title.trim(), group, category, amount: value, paidBy: payer, date: new Date().toISOString().slice(0, 10), participants: [...participants], shares, createdBy: userId };
      setExpenses(old => [created, ...old]); setUserGroups(old => old.map(g => g.id === selectedGroup.id ? { ...g, amount: g.amount + value } : g));
      setShowAdd(false); setTitle(''); setAmount(''); setSplit('Equal'); setCustomShares({}); setFormError(''); setTab('Home');
    })();
  };

  const deleteExpense = () => {
    if (!editingExpenseId) return;
    const expense = expenses.find(e => e.id === editingExpenseId);
    if (!expense || expense.createdBy !== userId) return;
    if (!window.confirm(`Delete "${expense.title}"? This will remove the expense and its split records and recalculate group balances. This cannot be undone.`)) return;
    setFormError('');
    void (async () => {
      const { error } = await supabase.rpc('delete_group_expense', { p_expense_id: editingExpenseId });
      if (error) { setFormError(error.message); return; }
      setExpenses(old => old.filter(e => e.id !== editingExpenseId));
      setUserGroups(old => old.map(g => g.id === expense.groupId
        ? { ...g, amount: Math.max(0, g.amount - expense.amount) }
        : g));
      setEditingExpenseId(null);
      setShowAdd(false);
      setTitle(''); setAmount(''); setSplit('Equal'); setCustomShares({});
      setRealtimeRefresh(v => v + 1);
    })();
  };

  const openEditExpense = (expense: Expense) => {
    if (expense.createdBy !== userId) return;
    const selectedGroup = userGroups.find(g => g.id === expense.groupId); if (!selectedGroup) return;
    setEditingExpenseId(expense.id); setTitle(expense.title); setAmount(String(expense.amount)); setGroup(selectedGroup.name); setCategory(expense.category); setPayer(expense.paidBy);
    setParticipants([...expense.participants]); setSplit('Custom'); setCustomShares(Object.fromEntries(Object.entries(expense.shares).map(([id, share]) => [id, String(share)])));
    setFormError(''); setShowAdd(true);
  };
  const openAddExpense = () => {
    setFormError('');
    setEditingExpenseId(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
    setPayer('me');
    setSplit('Equal');
    setCustomShares({});
    const selected = userGroups.find(g => g.name === group) ?? userGroups[0];
    if (!selected) {
      setGroup('');
      setParticipants(['me']);
      setShowAdd(true);
      return;
    }

    // Open the sheet immediately using the members already in app state.
    setGroup(selected.name);
    const cachedMembers = selected.members.length ? selected.members : ['me'];
    setParticipants(cachedMembers);
    setShowAdd(true);

    // Refresh membership and names in the background; never block opening the form.
    void (async () => {
      const { data: memberships, error: membershipError } = await supabase
        .from('group_members').select('user_id').eq('group_id', selected.id);
      if (membershipError) {
        setFormError(`Couldn't refresh this group's members: ${membershipError.message}`);
        return;
      }
      const memberIds = [...new Set((memberships ?? []).map((row:any) => row.user_id as string))];
      if (!memberIds.length) {
        setParticipants(['me']);
        setUserGroups(old => old.map(g => g.id === selected.id ? { ...g, members: ['me'] } : g));
        return;
      }
      const { data: profiles, error: profileError } = await supabase
        .from('profiles').select('id, display_name, email, avatar_url').in('id', memberIds);
      if (profileError) {
        setFormError(`Couldn't refresh member profiles: ${profileError.message}`);
        return;
      }
      const profileById = new Map((profiles ?? []).map((p:any) => [p.id, p]));
      const refreshedDirectory: Member[] = memberIds.map(id => {
        const profile:any = profileById.get(id);
        const isMe = id === userId;
        const name = isMe ? 'You' : (profile?.display_name || profile?.email?.split('@')[0] || 'Ambag member');
        return { id: isMe ? 'me' : id, name, initials: name.slice(0,1).toUpperCase(), color: isMe ? '#d9e8d8' : '#e5e9df' };
      });
      const refreshedMemberIds = memberIds.map(id => id === userId ? 'me' : id);
      setMemberDirectory(old => {
        const byId = new Map(old.map(member => [member.id, member]));
        refreshedDirectory.forEach(member => byId.set(member.id, member));
        return [...byId.values()];
      });
      setUserGroups(old => old.map(g => g.id === selected.id ? { ...g, members: refreshedMemberIds } : g));
      setParticipants(old => old.length ? old.filter(id => refreshedMemberIds.includes(id)) : refreshedMemberIds);
      setPayer(old => refreshedMemberIds.includes(old) ? old : 'me');
    })();
  };

  const navigation = [
    { label: 'Home', icon: Home }, { label: 'Groups', icon: Users },
    { label: 'Add', icon: Plus }, { label: 'Balances', icon: Wallet },
    { label: 'Profile', icon: UserRound },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" aria-label="Ambag"><img className="brand-logo" src="https://raw.githubusercontent.com/web2table/Ambag/main/ambag.png" alt="Ambag" /></div>
        <button className="icon-button notification" aria-label="Notifications" onClick={() => setTab('Balances')}><Bell size={19}/>{incomingPayments.length > 0 && <i />}</button>
      </header>

      <main className="main-content">
        {dataError && <p className="form-error" role="alert">{dataError}</p>}
        {dataLoading && <p className="muted">Syncing your groups and expenses…</p>}
        {tab === 'Home' && <>
          <p className="eyebrow">YOUR SHARED SPACE</p>
          <h1>Welcome to Ambag <span className="spark">✳</span></h1>

          <section className="ambag-hero" aria-label="Ambag quote">
            <span className="ambag-hero-attribution">DDS and Apologies once said:</span>
            <h2>“Ikaw? Anong ambag mo?”</h2>
            <span className="ambag-hero-mark" aria-hidden="true">✳</span>
          </section>

          <section className="section">
            <div className="section-heading"><div><p className="eyebrow">YOUR CIRCLES</p><h2>Groups you're in</h2></div><button className="text-button" onClick={() => setTab('Groups')}>See all <ChevronRight size={15}/></button></div>
            <div className="group-scroll">
              {userGroups.map(g => <button className="group-card" key={g.name} onClick={() => { setTab('Groups'); setDetail(g.name); }}>
                <span className={`group-icon ${g.tint}`}><g.icon size={20}/></span>
                <b>{g.name}</b><small>{g.members.length} members</small><strong>{money(g.amount)}</strong>
                <span className="avatar-stack">{g.members.slice(0, 3).map(id => <i key={id} style={{ background: person(id).color }}>{person(id).initials}</i>)}</span>
              </button>)}
            </div>
          </section>

          <section className="section">
            <div className="section-heading"><div><p className="eyebrow">KEEP TRACK</p><h2>Recent activity</h2></div><button className="text-button" onClick={() => setTab('Groups')}>View all <ChevronRight size={15}/></button></div>
            <div className="activity-list">{expenses.slice(0, 5).map(e => <ExpenseRow key={e.id} expense={e} getPersonName={id => memberDirectory.find(m => m.id === id)?.name ?? 'Member'} onClick={() => setSelectedExpenseId(e.id)} canEdit={e.createdBy === userId} />)}{expenses.length === 0 && <p className="empty-state">No expenses yet. Add your first shared expense when you're ready.</p>}</div>
          </section>
          <button className="floating-add" onClick={openAddExpense}><Plus size={20}/> Add expense</button>
        </>}

        {tab === 'Groups' && (detail ? <section className="group-detail-page">
          <div className="sheet-heading"><div><p className="eyebrow">GROUP OVERVIEW</p><h1>{detail}</h1></div></div>
          <div className="group-financial-summary" aria-label="Group financial summary">
            <div className="financial-summary-row">
              <span>Total expenses</span>
              <b>{money(expenses.filter(e => e.group === detail).reduce((s, e) => s + e.amount, 0))}</b>
            </div>
            <div className="financial-summary-divider"/>
            <div className="financial-summary-row balance-summary-row">
              <span>Your balance</span>
              <b className={(groupNetBalances[userId] ?? 0) > 0.009 ? 'balance-positive' : (groupNetBalances[userId] ?? 0) < -0.009 ? 'balance-negative' : ''}>
                {(groupNetBalances[userId] ?? 0) > 0.009 ? `You are owed ${money(groupNetBalances[userId])}` : (groupNetBalances[userId] ?? 0) < -0.009 ? `You owe ${money(Math.abs(groupNetBalances[userId] ?? 0))}` : 'You are all settled'}
              </b>
            </div>
          </div>
          <details className="expense-history-accordion">
            <summary><span><Receipt size={16}/> Expense history</span><span className="history-count">{expenses.filter(e => e.group === detail).length} {expenses.filter(e => e.group === detail).length === 1 ? 'expense' : 'expenses'} <ChevronDown size={16}/></span></summary>
            <div className="activity-list">
              {expenses.filter(e => e.group === detail).map(e => <ExpenseRow key={e.id} expense={e} getPersonName={id => groupMembers.find(m => m.id === id)?.name ?? 'Member'} onClick={() => setSelectedExpenseId(e.id)} canEdit={e.createdBy === userId} />)}
              {expenses.filter(e => e.group === detail).length === 0 && <p className="empty-state">No expenses in this group yet.</p>}
            </div>
          </details>

          {groupMembers.some(m => m.id === userId && m.role === 'owner') && groupMembers.filter(m => m.id !== userId).length > 0 && <section className="group-member-management">
            <h3>Group members</h3>
            {groupMembers.filter(m => m.id !== userId).map(member => <div className="group-member-manage-row" key={member.id}>
              <span className="grow"><b>{member.name}</b><small>{member.email || 'Group member'}</small></span>
              <button className="text-button remove-member-button" disabled={removeMemberBusyId === member.id} onClick={() => {
                if (!window.confirm(`Remove ${member.name} from ${detail}? Their past expense records will be kept.`)) return;
                setRemoveMemberBusyId(member.id);
                setInviteError('');
                void (async () => {
                  const selected = userGroups.find(g => g.name === detail);
                  if (!selected) {
                    setInviteError('Could not find this group. Please refresh and try again.');
                    setRemoveMemberBusyId('');
                    return;
                  }
                  try {
                    // Bound the UI wait so a stalled network request cannot leave the
                    // Remove button permanently disabled. The server function also has
                    // database lock/statement timeouts.
                    let timeoutId: ReturnType<typeof setTimeout> | undefined;
                    const timeout = new Promise<never>((_, reject) => {
                      timeoutId = setTimeout(() => reject(new Error('Removing this member is taking too long. Check your connection, refresh the group, and verify the member list before trying again.')), 25000);
                    });
                    const request = supabase.rpc('remove_group_member', { p_group_id: selected.id, p_member_id: member.id });
                    let result: Awaited<typeof request>;
                    try {
                      result = await Promise.race([request, timeout]);
                    } finally {
                      if (timeoutId) clearTimeout(timeoutId);
                    }
                    if (result.error) {
                      setInviteError(result.error.message);
                      return;
                    }
                    setGroupMembers(old => old.filter(m => m.id !== member.id));
                    setUserGroups(old => old.map(g => g.id === selected.id ? { ...g, members: g.members.filter(id => id !== member.id) } : g));
                    setInviteError('');
                    setRealtimeRefresh(v => v + 1);
                  } catch (error) {
                    setInviteError(error instanceof Error ? error.message : 'Could not remove this member. Please try again.');
                  } finally {
                    setRemoveMemberBusyId('');
                  }
                })();
              }}>{removeMemberBusyId === member.id ? 'Removing…' : 'Remove'}</button>
            </div>)}
          </section>}
          <section className="group-member-management leave-group-section">
            <h3>Leave group</h3>
            <p className="muted">You can leave this group at any time. Your past expenses and payment history will remain recorded.</p>
            <button className="text-button remove-member-button" disabled={leaveGroupBusy} onClick={() => {
              const selected = userGroups.find(g => g.name === detail);
              if (!selected) return;
              const isOwner = groupMembers.some(m => m.id === userId && m.role === 'owner');
              const hasOtherMembers = groupMembers.some(m => m.id !== userId);
              const confirmMessage = isOwner && !hasOtherMembers
                ? `You are the last member of ${detail}. Leaving will permanently delete this group and its expenses, splits, settlements, and invitations. Continue?`
                : isOwner
                  ? `Leave ${detail}? Ownership will be transferred to the longest-standing remaining member (admins are prioritized). Your historical expenses and settlements will remain.`
                  : `Leave ${detail}? Your historical expenses and settlements will remain in the group records.`;
              if (!window.confirm(confirmMessage)) return;
              setLeaveGroupBusy(true);
              setInviteError('');
              void (async () => {
                try {
                  let timeoutId: ReturnType<typeof setTimeout> | undefined;
                  const timeout = new Promise<never>((_, reject) => {
                    timeoutId = setTimeout(() => reject(new Error('Leaving this group is taking too long. Check your connection and refresh before trying again.')), 25000);
                  });
                  let result;
                  try {
                    result = await Promise.race([supabase.rpc('leave_group', { p_group_id: selected.id }), timeout]);
                  } finally {
                    if (timeoutId) clearTimeout(timeoutId);
                  }
                  if (result.error) {
                    setInviteError(result.error.message);
                    return;
                  }
                  setUserGroups(old => old.filter(g => g.id !== selected.id));
                  setGroupMembers([]);
                  setGroupSettlements([]);
                  setGroupNetBalances({});
                  setGroupPairBalances({});
                  setDetail('');
                  setInviteLink('');
                  setInviteNotice('');
                  setRealtimeRefresh(v => v + 1);
                } catch (error) {
                  setInviteError(error instanceof Error ? error.message : 'Could not leave this group. Please try again.');
                } finally {
                  setLeaveGroupBusy(false);
                }
              })();
            }}>{leaveGroupBusy ? 'Leaving group…' : 'Leave this group'}</button>
            {inviteError && <p className="form-error" role="alert">{inviteError}</p>}
          </section>
          <div className="settlement-section">
            {showPayment && <div className="payment-modal-backdrop" onClick={() => { if (!paymentBusy) { setShowPayment(false); setPaymentError(""); } }}><div className="payment-form payment-modal" role="dialog" aria-modal="true" aria-label="Send payment for confirmation" onClick={e => e.stopPropagation()}>
              <p className="payment-recipient-label">Payment to <b>{groupMembers.find(m => m.id === paymentPayee)?.name ?? personalBalances.find(b => b.counterpartyId === paymentPayee && b.groupName === detail)?.counterpartyName ?? 'selected member'}</b></p>
              <button className="text-button payment-cancel" onClick={() => { setShowPayment(false); setPaymentError(''); }}>Cancel</button>
              <div className="payment-balance-due"><span>Total outstanding</span><strong>{money(personalBalances.find(b => b.counterpartyId === paymentPayee && b.groupName === detail && b.direction === 'owed')?.amount ?? 0)}</strong><small>Suggested payment is prefilled below. You can edit it for a partial payment.</small></div>
              <label className="field-label">Amount paid</label>
              <div className="amount-field"><b>₱</b><input type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="0.00" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)}/></div>
              <label className="field-label">Payment method</label>
              <StyledDropdown value={paymentMethod} onChange={setPaymentMethod} options={['GCash','Cash','Bank transfer','Maya','Other'].map(method => ({ value: method, label: method }))}/>
              <label className="field-label">Note (optional)</label>
              <input className="field" placeholder="e.g. Boracay hotel share" value={paymentNote} onChange={e => setPaymentNote(e.target.value)}/>
              <p className="split-hint">The recipient must confirm this payment before it reduces the outstanding balance.</p>
              {paymentError && <p className="form-error" role="alert">{paymentError}</p>}
              <button className="primary-button full" disabled={paymentBusy || !paymentPayee || !(Number(paymentAmount) > 0)} onClick={() => {
                setPaymentBusy(true); setPaymentError('');
                void (async () => {
                  const { data, error } = await supabase.rpc('record_group_payment', {
                    p_group_id: userGroups.find(g => g.name === detail)?.id,
                    p_payee_id: paymentPayee,
                    p_amount: Number(paymentAmount),
                    p_payment_method: paymentMethod,
                    p_note: paymentNote || null
                  });
                  setPaymentBusy(false);
                  if (error) { setPaymentError(error.message); return; }
                  setPaymentAmount(''); setPaymentNote(''); setPaymentPayee(''); setShowPayment(false);
                  const selected = userGroups.find(g => g.name === detail);
                  if (selected) {
                    const { data: refreshed } = await supabase.from('settlements')
                      .select('id, payer_id, payee_id, amount, status, payment_method, note, created_at, confirmed_at')
                      .eq('group_id', selected.id).order('created_at', { ascending: false });
                    setGroupSettlements(refreshed ?? []);
                  }
                  setInviteNotice('Payment request sent. The recipient must confirm it.');
                })();
              }}>{paymentBusy ? 'Sending request…' : 'Send for confirmation'}</button>
            </div></div>}
            <div className="payment-list">
              {groupSettlements.filter(p => p.payee_id === userId && p.status === 'pending').map(p => {
                const sender = groupMembers.find(m => m.id === p.payer_id)?.name || 'A group member';
                return <div className="payment-request" key={p.id}>
                  <div><b>{sender} says they paid you {money(Number(p.amount))}</b><small>{p.payment_method} · Awaiting your confirmation</small>{p.note && <small>{p.note}</small>}</div>
                  <div className="payment-actions">
                    <button className="primary-button" onClick={() => {
                      void (async () => {
                        const { error } = await supabase.rpc('respond_to_group_payment',{p_settlement_id:p.id,p_approve:true});
                        if (error) { setPaymentError(error.message); return; }
                        setGroupSettlements(old => old.map(x => x.id === p.id ? {...x,status:'confirmed',confirmed_at:new Date().toISOString()} : x));
                        setGroupNetBalances(old => ({...old,[p.payer_id]:(old[p.payer_id] ?? 0) + Number(p.amount),[p.payee_id]:(old[p.payee_id] ?? 0) - Number(p.amount)}));
                      })();
                    }}>Confirm</button>
                    <button className="text-button" onClick={() => {
                      void (async () => {
                        const { error } = await supabase.rpc('respond_to_group_payment',{p_settlement_id:p.id,p_approve:false});
                        if (error) { setPaymentError(error.message); return; }
                        setGroupSettlements(old => old.map(x => x.id === p.id ? {...x,status:'rejected'} : x));
                      })();
                    }}>Decline</button>
                  </div>
                </div>;
              })}
              {groupSettlements.filter(p => p.payer_id === userId && p.status === 'pending').map(p => <p className="split-hint" key={p.id}>Your payment of {money(Number(p.amount))} is awaiting confirmation from {groupMembers.find(m => m.id === p.payee_id)?.name || 'the recipient'}.</p>)}
              {paymentError && !showPayment && <p className="form-error" role="alert">{paymentError}</p>}
            </div>
          </div>
          <details className="invite-accordion">
            <summary><span><Users size={16}/> Invite people</span><ChevronDown size={17}/></summary>
            <div className="invite-accordion-content">
          <label className="field-label">Email address</label>
          <input className="field" type="email" placeholder="friend@example.com" value={inviteEmail} onChange={e => {setInviteEmail(e.target.value);setInviteError('');setInviteNotice('');}}/>
          <button className="outline-button full" disabled={inviteBusy || !inviteEmail.trim()} onClick={() => {
            const selected = userGroups.find(g => g.name === detail);
            if (!selected) return;
            setInviteBusy(true); setInviteError(''); setInviteNotice('');
            void (async () => {
              const {data,error} = await supabase.rpc('create_group_invitation',{p_group_id:selected.id,p_email:inviteEmail.trim()}).single();
              setInviteBusy(false);
              if (error || !data) {setInviteError(error?.message ?? 'Could not create invitation.');return;}
              const result = data as unknown as {invitation_token:string;expires_at:string};
              const url = window.location.origin + window.location.pathname + '?invite=' + encodeURIComponent(result.invitation_token);
              setInviteLink(url);
              const subject = encodeURIComponent(`Join my Ambag group: ${detail}`);
              const body = encodeURIComponent(`I'd like you to join our Ambag group "${detail}". Open this invitation link to join: ${url}\n\nThis link expires in 7 days.`);
              window.location.href = `mailto:${encodeURIComponent(inviteEmail.trim())}?subject=${subject}&body=${body}`;
              setInviteNotice('Invitation link created. Your email app should open with the invite ready to send.');
            })();
          }}>{inviteBusy ? 'Preparing invitation…' : 'Invite by email'}</button>
          <button className="outline-button full" disabled={inviteBusy} onClick={() => {
            const selected = userGroups.find(g => g.name === detail);
            if (!selected) return;
            setInviteBusy(true); setInviteError(''); setInviteNotice('');
            void (async () => {
              const {data,error} = await supabase.rpc('create_group_invitation',{p_group_id:selected.id,p_email:null}).single();
              setInviteBusy(false);
              if (error || !data) {setInviteError(error?.message ?? 'Could not create invitation link.');return;}
              const result = data as unknown as {invitation_token:string;expires_at:string};
              const url = window.location.origin + window.location.pathname + '?invite=' + encodeURIComponent(result.invitation_token);
              setInviteLink(url); setInviteNotice('Private invitation link created. It expires in 7 days.');
              try { await navigator.clipboard.writeText(url); setInviteNotice('Private invitation link copied. It expires in 7 days.'); } catch { /* link remains available below */ }
            })();
          }}><Users size={16}/> Create private invite link</button>
          {inviteLink && <div className="invite-link"><input className="field" readOnly value={inviteLink}/><button className="icon-button invite-copy-button" aria-label="Copy invitation link" title="Copy link" onClick={() => {void navigator.clipboard.writeText(inviteLink);setInviteNotice('Invite link copied.');}}><Copy size={17}/></button></div>}
          {inviteNotice && <p className="success-note">{inviteNotice}</p>}
          {inviteError && <p className="form-error" role="alert">{inviteError}</p>}
            </div>
          </details>
        </section> : <>
          <div className="page-heading"><p className="eyebrow">YOUR PEOPLE</p><h1>Your groups</h1><p className="muted">Keep shared plans and expenses together.</p></div>
          <div className="search-field"><Search size={17}/><input placeholder="Search groups" value={search} onChange={e => setSearch(e.target.value)}/></div>
          <div className="group-list">
            {userGroups.filter(g => g.name.toLowerCase().includes(search.toLowerCase())).map(g => <button className="group-list-row" key={g.name} onClick={() => setDetail(g.name)}>
              <span className={`group-icon ${g.tint}`}><g.icon size={20}/></span><span className="grow"><b>{g.name}</b><small>{g.members.length} members · {money(g.amount)} total</small></span><ChevronRight size={18}/>
            </button>)}
          </div>
          <button className="outline-button" onClick={() => { setNewGroupName(''); setNewGroupMembers(['me']); setGroupError(''); setShowCreateGroup(true); }}><Plus size={17}/> Create a group</button>
        </>)}

        {tab === 'Balances' && <>
          <div className="page-heading"><p className="eyebrow">SETTLE UP</p><h1>Balances</h1><p className="muted">Your outstanding balances across all groups.</p></div>
          {(() => {
            const owed = personalBalances.filter(b => b.direction === 'owes').reduce((sum,b) => sum + b.amount, 0);
            const owe = personalBalances.filter(b => b.direction === 'owed').reduce((sum,b) => sum + b.amount, 0);
            return <>
              <div className="personal-balance-summary">
                <div><small>YOU ARE OWED</small><strong>{money(owed)}</strong></div>
                <div><small>YOU OWE</small><strong>{money(owe)}</strong></div>
              </div>
              <section className="incoming-payments-section">
                <div className="section-heading"><h3>Payment requests</h3><span>{incomingPayments.length} pending</span></div>
                {incomingPayments.length === 0 ? <p className="empty-state">No payment requests waiting for your confirmation.</p> : incomingPayments.map(p => <div className="incoming-payment-card" key={p.id}>
                  <div className="incoming-payment-info"><b>{p.payerName} says they paid you {money(Number(p.amount))}</b><small>{p.groupName} · {p.payment_method || 'Payment'}{p.note ? ' · ' + p.note : ''}</small></div>
                  <div className="incoming-payment-actions">
                    <button className="primary-button" disabled={incomingPaymentBusyId === p.id} onClick={() => {
                      setIncomingPaymentBusyId(p.id);
                      void (async () => {
                        const { error } = await supabase.rpc('respond_to_group_payment', { p_settlement_id: p.id, p_approve: true });
                        setIncomingPaymentBusyId('');
                        if (error) { setPaymentError(error.message); return; }
                        setIncomingPayments(old => old.filter(x => x.id !== p.id));
                        setRealtimeRefresh(v => v + 1);
                      })();
                    }}>{incomingPaymentBusyId === p.id ? 'Saving…' : 'Confirm'}</button>
                    <button className="text-button" disabled={incomingPaymentBusyId === p.id} onClick={() => {
                      setIncomingPaymentBusyId(p.id);
                      void (async () => {
                        const { error } = await supabase.rpc('respond_to_group_payment', { p_settlement_id: p.id, p_approve: false });
                        setIncomingPaymentBusyId('');
                        if (error) { setPaymentError(error.message); return; }
                        setIncomingPayments(old => old.filter(x => x.id !== p.id));
                      })();
                    }}>Decline</button>
                  </div>
                </div>)}
              </section>
              {paymentError && <p className="form-error" role="alert">{paymentError}</p>}
              <section className="personal-balance-section">
                <div className="section-heading"><h3>People to settle with</h3><span>{personalBalances.length} {personalBalances.length === 1 ? 'balance' : 'balances'}</span></div>
                {personalBalancesError && <p className="form-error">{personalBalancesError}</p>}
                {personalBalances.map((b,i) => <button className="personal-balance-row" key={b.groupId + b.counterpartyId + i} onClick={() => { setSelectedPersonalBalance(b); setPersonalBalancesError(''); }}>
                  <span className="group-icon sage"><Users size={18}/></span>
                  <span className="grow"><b>{b.counterpartyName}</b><small>{b.groupName} · {b.direction === 'owes' ? 'Owes you' : 'You owe'}</small></span>
                  <strong className={b.direction === 'owes' ? 'balance-positive' : 'balance-negative'}>{money(b.amount)}</strong>
                  {b.direction === 'owed' && <span className="balance-settle-action" onClick={e => { e.stopPropagation(); setDetail(b.groupName); setTab('Groups'); setPaymentPayee(b.counterpartyId); setPaymentAmount(b.amount.toFixed(2)); setPaymentNote(''); setPaymentError(''); setShowPayment(true); }} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setDetail(b.groupName); setTab('Groups'); setPaymentPayee(b.counterpartyId); setPaymentAmount(''); setPaymentNote(''); setPaymentError(''); setShowPayment(true); } }}>Settle</span>}
                  <ChevronRight size={16}/>
                </button>)}
                {personalBalances.length === 0 && !personalBalancesError && <p className="empty-state">You're all caught up. When someone owes you or you owe a group member, it will appear here.</p>}
              </section>
            </>;
          })()}
        </>}

        {tab === 'Profile' && <>
          <div className="page-heading"><p className="eyebrow">YOUR ACCOUNT</p><h1>Profile</h1></div>
          <div className="profile-card"><img className="profile-photo" src={user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ''} alt=""/><h2>{user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Ambag member'}</h2><p>{user?.email}</p><small>GOOGLE ACCOUNT</small></div>
          <div className="settings-list">
            {[{icon: Bell, label: 'Notifications'}, {icon: Receipt, label: 'Expense preferences'}, {icon: Settings, label: 'App settings'}, {icon: LogOut, label: 'Sign out'}].map(item => <button key={item.label} onClick={() => item.label === 'Sign out' ? signOut() : alert('This setting will be available in a later update.')}><item.icon size={19}/><b>{item.label}</b><ChevronRight size={18}/></button>)}
          </div>
        </>}

        {selectedPersonalBalance && (() => {
          const selected = selectedPersonalBalance;
          const debtorId = selected.direction === 'owes' ? selected.counterpartyId : userId;
          const creditorId = selected.direction === 'owes' ? userId : selected.counterpartyId;
          const shareFor = (expense: Expense, id: string) => Number(expense.shares[id === userId ? 'me' : id] ?? 0);
          const expenseEntries = expenses
            .filter(expense => expense.groupId === selected.groupId)
            .flatMap(expense => {
              const payerId = expense.paidBy === 'me' ? userId : expense.paidBy;
              const debtorShare = shareFor(expense, debtorId);
              const creditorShare = shareFor(expense, creditorId);
              const entries: {id:string;title:string;detail:string;amount:number;label:string}[] = [];
              if (payerId === creditorId && debtorShare > 0) entries.push({
                id: `expense-${expense.id}-debt`, title: expense.title,
                detail: `${expense.category} · ${expense.date} · Paid by ${payerId === userId ? 'You' : person(payerId).name} · Total expense ${money(expense.amount)}`,
                amount: debtorShare, label: 'Member share'
              });
              if (payerId === debtorId && creditorShare > 0) entries.push({
                id: `expense-${expense.id}-offset`, title: expense.title,
                detail: `${expense.category} · ${expense.date} · Paid by ${payerId === userId ? 'You' : person(payerId).name} · Total expense ${money(expense.amount)}`,
                amount: -creditorShare, label: 'Offsetting share'
              });
              return entries;
            });
          const repaymentEntries = balanceDetailSettlements.map(payment => ({
            id: `payment-${payment.id}`,
            title: payment.payment_method ? `${payment.payment_method} repayment` : 'Confirmed repayment',
            detail: `${new Date(payment.confirmed_at || payment.created_at).toLocaleDateString('en-PH')}${payment.note ? ` · ${payment.note}` : ''}`,
            amount: payment.payer_id === debtorId ? -Number(payment.amount) : Number(payment.amount),
            label: 'Confirmed repayment'
          }));
          const entries = [...expenseEntries, ...repaymentEntries].sort((a,b) => {
            const dateFor = (id:string) => {
              const expense = expenses.find(e => id.startsWith(`expense-${e.id}-`));
              if (expense) return expense.date;
              const payment = balanceDetailSettlements.find(p => id === `payment-${p.id}`);
              return payment?.confirmed_at || payment?.created_at || '';
            };
            return String(dateFor(b.id)).localeCompare(String(dateFor(a.id)));
          });
          const grossExpenseShares = expenseEntries.filter(e => e.amount > 0).reduce((sum,e) => sum + e.amount, 0);
          const offsets = expenseEntries.filter(e => e.amount < 0).reduce((sum,e) => sum + Math.abs(e.amount), 0);
          const repayments = balanceDetailSettlements.filter(p => p.payer_id === debtorId).reduce((sum,p) => sum + Number(p.amount), 0);
          return <div className="overlay balance-detail-overlay" onClick={() => setSelectedPersonalBalance(null)}>
            <div className="sheet balance-detail-sheet" role="dialog" aria-modal="true" aria-label={`Balance breakdown for ${selected.counterpartyName}`} onClick={event => event.stopPropagation()}>
              <div className="sheet-heading">
                <div><p className="eyebrow">BALANCE BREAKDOWN · ${selected.groupName}</p><h2>${selected.counterpartyName}</h2></div>
                <button className="icon-button" aria-label="Close balance breakdown" onClick={() => setSelectedPersonalBalance(null)}><X size={20}/></button>
              </div>
              <div className="balance-detail-total">
                <span>${selected.direction === 'owes' ? 'They owe you' : 'You owe them'}</span>
                <strong>${money(selected.amount)}</strong>
                <small>Net outstanding balance in ${selected.groupName}</small>
              </div>
              <div className="balance-detail-summary">
                <div><small>EXPENSE SHARES</small><b>${money(grossExpenseShares)}</b></div>
                <div><small>OFFSETS</small><b>−${money(offsets)}</b></div>
                <div><small>REPAID</small><b>−${money(repayments)}</b></div>
              </div>
              <div className="balance-detail-section-heading"><h3>What makes up this balance?</h3><span>${expenseEntries.length} expense entries</span></div>
              {balanceDetailLoading ? <p className="empty-state">Loading confirmed repayments…</p> : entries.length ? <div className="balance-detail-ledger">
                {entries.map(entry => <div className="balance-detail-entry" key={entry.id}>
                  <span className="balance-entry-icon">{entry.label === 'Confirmed repayment' ? <Wallet size={17}/> : <Receipt size={17}/>}</span>
                  <span className="balance-entry-copy"><b>${entry.title}</b><small>${entry.detail}</small><em>${entry.label}</em></span>
                  <strong className={entry.amount < 0 ? 'balance-entry-credit' : 'balance-entry-debit'}>{entry.amount < 0 ? '−' : '+'}{money(Math.abs(entry.amount))}</strong>
                </div>)}
              </div> : <p className="empty-state">No individual expense shares or confirmed repayments were found for this member in this group.</p>}
              <p className="balance-detail-note">Expense shares above are read from the existing expense records. Confirmed repayments are listed separately; they do not edit or reduce the original expense records.</p>
              {selected.direction === 'owed' && <button className="primary-button full" onClick={() => {
                setDetail(selected.groupName);
                setTab('Groups');
                setPaymentPayee(selected.counterpartyId);
                setPaymentAmount(selected.amount.toFixed(2));
                setPaymentNote('');
                setPaymentError('');
                setShowPayment(true);
                setSelectedPersonalBalance(null);
              }}>Record a repayment</button>}
            </div>
          </div>;
        })()}

        {selectedExpenseId && (() => {
          const expense = expenses.find(item => item.id === selectedExpenseId);
          if (!expense) return null;
          const payerName = person(expense.paidBy).name;
          const participantRows = expense.participants.map(memberId => ({
            id: memberId,
            name: person(memberId).name,
            share: Number(expense.shares[memberId] ?? 0)
          }));
          const myShare = expense.shares['me'] ?? expense.shares[userId] ?? 0;
          const isParticipant = expense.participants.includes('me') || expense.participants.includes(userId);
          return <div className="overlay" onClick={() => setSelectedExpenseId(null)}>
            <div className="sheet add-sheet" role="dialog" aria-modal="true" aria-label="Expense details" onClick={event => event.stopPropagation()}>
              <div className="sheet-heading">
                <div><p className="eyebrow">EXPENSE BREAKDOWN</p><h2>Expense details</h2></div>
                <button className="icon-button" aria-label="Close expense details" onClick={() => setSelectedExpenseId(null)}><X size={20}/></button>
              </div>
              <div style={{padding:'18px',borderRadius:'16px',background:'#edf2eb',marginBottom:'18px'}}>
                <p className="eyebrow" style={{margin:'0 0 6px'}}>{expense.category} · {expense.group}</p>
                <h2 style={{margin:'0 0 8px',fontSize:'22px'}}>{expense.title}</h2>
                <strong style={{fontSize:'28px',color:'#174b3b'}}>{money(expense.amount)}</strong>
                <p className="muted" style={{margin:'8px 0 0'}}>Expense date: {expense.date}</p>
              </div>
              <div style={{display:'grid',gap:'12px',marginBottom:'20px'}}>
                <div style={{display:'flex',justifyContent:'space-between',gap:'12px'}}><span className="muted">Paid by</span><b style={{textAlign:'right'}}>{payerName}</b></div>
                <div style={{display:'flex',justifyContent:'space-between',gap:'12px'}}><span className="muted">Participants</span><b>{participantRows.length}</b></div>
                <div style={{display:'flex',justifyContent:'space-between',gap:'12px'}}><span className="muted">Split type</span><b>Recorded shares</b></div>
              </div>
              {expense.notes && <section style={{marginBottom:'18px'}}><h3 style={{marginBottom:'6px'}}>Notes</h3><p className="muted" style={{whiteSpace:'pre-wrap'}}>{expense.notes}</p></section>}
              <section style={{marginBottom:'18px'}}>
                <h3 style={{marginBottom:'10px'}}>Who shares this expense?</h3>
                <div style={{display:'grid',gap:'0'}}>
                  {participantRows.map((row,index) => <div key={row.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'12px',padding:'13px 0',borderBottom:index === participantRows.length-1 ? 'none':'1px solid #e7e9e3'}}>
                    <span><b>{row.name}</b>{row.id === expense.paidBy && <small style={{display:'block',color:'#748078'}}>Paid the expense</small>}</span>
                    <b style={{whiteSpace:'nowrap'}}>{money(row.share)}</b>
                  </div>)}
                </div>
              </section>
              <div style={{padding:'14px 16px',borderRadius:'14px',background:'#f5f3ed',marginBottom:'14px'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'12px'}}>
                  <span><b>{isParticipant ? 'Your share' : 'You were not included'}</b><small style={{display:'block',color:'#778078'}}>{isParticipant ? 'Your recorded portion of this expense' : 'This expense is visible for group transparency.'}</small></span>
                  <strong style={{fontSize:'20px',color:'#174b3b',whiteSpace:'nowrap'}}>{isParticipant ? money(myShare) : '—'}</strong>
                </div>
              </div>
              <p className="split-hint">This is the original expense split. Confirmed repayments are tracked separately in group balances and are not assigned to an individual expense.</p>
              {expense.createdBy === userId && <button className="primary-button full" onClick={() => { setSelectedExpenseId(null); openEditExpense(expense); }}>Edit expense</button>}
            </div>
          </div>;
        })()}
        
        {showAdd && <div className="overlay" onClick={() => { setShowAdd(false); setEditingExpenseId(null); }}><div className="sheet add-sheet" onClick={e => e.stopPropagation()}>
          <div className="sheet-heading"><div><p className="eyebrow">SHARE THE COST</p><h2>{editingExpenseId ? 'Edit expense' : 'Add an expense'}</h2></div><button className="icon-button" onClick={() => { setShowAdd(false); setEditingExpenseId(null); setFormError(''); }}><X size={20}/></button></div>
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
          <label className="field-label">Paid by</label>
          <StyledDropdown value={payer} onChange={setPayer} placeholder="Choose who paid" options={activeGroupPeople.map(p => ({ value: p.id, label: p.name }))}/>
          <label className="field-label">Who was involved?</label><div className="choice-list">{activeGroupPeople.map(p => <button key={p.id} className={participants.includes(p.id) ? 'chosen' : ''} onClick={() => { setParticipants(old => old.includes(p.id) ? old.filter(id => id !== p.id) : [...old, p.id]); setCustomShares(old => { const next = { ...old }; delete next[p.id]; return next; }); setFormError(''); }}>{p.name}{participants.includes(p.id) && <Check size={13}/>}</button>)}</div>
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
          {editingExpenseId && <button type="button" className="expense-delete-button" onClick={deleteExpense}> <Trash2 size={16}/> Delete expense</button>}
          <button className="primary-button full" disabled={!title.trim() || amountCents <= 0 || participants.length === 0 || !splitMatches} onClick={saveExpense}>{editingExpenseId ? "Save changes" : "Save expense"} <Check size={17}/></button>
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
          void (async () => {
            const { data, error: createError } = await supabase.rpc('create_group', { p_name: name }).single();
            const created = data as unknown as { id: string; name: string } | null;
            if (createError || !created) { setGroupError(createError?.message ?? 'Could not create this group.'); return; }
            setUserGroups(old => [...old, { id: created.id, name: created.name, members: ['me'], amount: 0, icon: Users, tint: 'sage' }]);
            setGroup(created.name); setParticipants(['me']); setShowCreateGroup(false); setTab('Groups');
          })();
        }}>Create group <Check size={17}/></button>
      </div></div>}

      <nav className="bottom-nav">{navigation.map(item => <button key={item.label} className={tab === item.label ? 'active' : ''} onClick={() => { if (item.label === 'Add') openAddExpense(); else { if (item.label === 'Groups') setDetail(''); setTab(item.label); } }}><item.icon size={21}/><small>{item.label}</small></button>)}</nav>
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
  if (loading) return <div className="auth-screen"><div className="auth-card"><img className="auth-logo-image" src="https://raw.githubusercontent.com/web2table/Ambag/main/ambag.png" alt="Ambag" /><p>Preparing your shared space…</p></div></div>;
  if (!user) return <div className="auth-screen"><div className="auth-card"><img className="auth-logo-image" src="https://raw.githubusercontent.com/web2table/Ambag/main/ambag.png" alt="Ambag" /><p className="eyebrow">YOUR SHARED SPACE</p><h1>Share life. Split fairly.</h1><p className="auth-copy">Keep group expenses, shared plans, and balances together with your people.</p><button className="google-signin" onClick={handleGoogleSignIn} disabled={signingIn}><span className="google-g">G</span>{signingIn ? 'Connecting to Google…' : 'Continue with Google'}</button>{error && <p className="form-error">{error}</p>}<small className="auth-terms">By continuing, you agree to use Ambag respectfully with your group.</small></div></div>;
  return <Dashboard />;
}
