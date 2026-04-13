/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  LayoutDashboard, 
  Wallet, 
  AlertCircle, 
  ShoppingBag, 
  Search, 
  Plus, 
  Trash2, 
  Edit3, 
  Printer, 
  Download, 
  Moon, 
  Sun, 
  MessageSquare, 
  X, 
  Filter,
  ChevronRight,
  TrendingUp,
  History,
  Calendar,
  Camera,
  Info,
  CheckCircle2,
  PlusSquare,
  Banknote,
  Settings,
  Shield,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

// --- Types ---
interface Member {
  id: string;
  name: string;
  phone: string;
  address: string;
  photo?: string;
  createdAt: string;
}

interface Payment {
  id: string;
  memberId: string;
  memberName: string;
  month: string;
  day: string;
  date: string;
  amount: number;
}

interface EmergencyTransaction {
  id: string;
  type: 'contribution' | 'usage';
  amount: number;
  reason: string;
  date: string;
  memberId?: string;
}

interface RationItem {
  id: string;
  name: string;
  quantity: string;
  price: number;
  memberId?: string;
  date?: string;
  month?: string;
  day?: string;
}

// --- Constants ---
const DEFAULT_MEMBERS: Member[] = [
  { id: '1', name: 'Ahmed Khan', phone: '0300-1234567', address: 'Street 1, Karachi', photo: 'https://picsum.photos/seed/ahmed/200', createdAt: new Date().toISOString() },
  { id: '2', name: 'Sana Ullah', phone: '0311-7654321', address: 'Block 4, Lahore', photo: 'https://picsum.photos/seed/sana/200', createdAt: new Date().toISOString() },
  { id: '3', name: 'Bilal Ahmed', phone: '0322-9876543', address: 'Sector G, Islamabad', photo: 'https://picsum.photos/seed/bilal/200', createdAt: new Date().toISOString() },
  { id: '4', name: 'Zainab Bibi', phone: '0333-1112223', address: 'Model Town, Multan', photo: 'https://picsum.photos/seed/zainab/200', createdAt: new Date().toISOString() },
  { id: '5', name: 'Omar Farooq', phone: '0344-4445556', address: 'Gulberg, Peshawar', photo: 'https://picsum.photos/seed/omar/200', createdAt: new Date().toISOString() },
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// --- Utility Functions ---
const formatCurrency = (amount: number) => `Rs. ${amount.toLocaleString()}`;

export default function App() {
  // --- State ---
  const [activeTab, setActiveTab] = useState<'dashboard' | 'members' | 'committee' | 'emergency' | 'ration' | 'settings'>('dashboard');
  const [isInitialized, setIsInitialized] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'user' | 'guest' | null>(null);
  const [currentUserMemberId, setCurrentUserMemberId] = useState<string | null>(null);
  const [adminPin, setAdminPin] = useState('1234');
  const [users, setUsers] = useState<{ id: string, name: string, role: 'admin' | 'user', pin: string }[]>([]);
  const [oldPinInput, setOldPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPin, setNewUserPin] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'user'>('user');
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [whatsappMessageTemplate, setWhatsappMessageTemplate] = useState('Assalam-o-Alaikum [Member Name], Aapki [Month] ki payment Rs. [Amount] tareekh [Date] ko receive ho gayi hai. Shukriya!');
  const [shopLogo, setShopLogo] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [emergencyTransactions, setEmergencyTransactions] = useState<EmergencyTransaction[]>([]);
  const [rationItems, setRationItems] = useState<RationItem[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'today' | 'month'>('all');
  const [filterMemberId, setFilterMemberId] = useState('all');
  const [filterMonth, setFilterMonth] = useState('all');
  
  // Modals
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memberPhotoPreview, setMemberPhotoPreview] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [editingEmergency, setEditingEmergency] = useState<EmergencyTransaction | null>(null);
  const [emergencyType, setEmergencyType] = useState<'contribution' | 'usage'>('usage');
  const [showRationModal, setShowRationModal] = useState(false);
  const [editingRation, setEditingRation] = useState<RationItem | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [showAIChat, setShowAIChat] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedMemberHistory, setSelectedMemberHistory] = useState<Member | null>(null);
  const [historyFilterType, setHistoryFilterType] = useState<'all' | 'payment' | 'ration' | 'emergency'>('all');
  const [historyFilterMonth, setHistoryFilterMonth] = useState('all');
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);

  // --- Toast Helper ---
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- Initialization ---
  useEffect(() => {
    const savedMembers = localStorage.getItem('committee_members');
    const savedPayments = localStorage.getItem('committee_payments');
    const savedEmergency = localStorage.getItem('committee_emergency');
    const savedRation = localStorage.getItem('committee_ration');
    const savedTheme = localStorage.getItem('committee_theme');
    const savedTab = localStorage.getItem('committee_active_tab');
    const savedRole = localStorage.getItem('committee_user_role') as 'admin' | 'user' | 'guest' | null;
    const savedMemberId = localStorage.getItem('committee_member_id');
    const savedAdminPin = localStorage.getItem('committee_admin_pin');
    const savedUsers = localStorage.getItem('committee_users');
    const savedWA = localStorage.getItem('committee_wa_enabled');
    const savedWATemplate = localStorage.getItem('committee_wa_template');
    const savedLogo = localStorage.getItem('committee_shop_logo');

    if (savedMembers) setMembers(JSON.parse(savedMembers));
    else setMembers(DEFAULT_MEMBERS);

    if (savedPayments) setPayments(JSON.parse(savedPayments));
    if (savedEmergency) setEmergencyTransactions(JSON.parse(savedEmergency));
    if (savedRation) setRationItems(JSON.parse(savedRation));
    if (savedTheme === 'dark') setIsDarkMode(true);
    if (savedTab) setActiveTab(savedTab as any);
    if (savedRole) setUserRole(savedRole);
    if (savedMemberId) setCurrentUserMemberId(savedMemberId);
    if (savedAdminPin) setAdminPin(savedAdminPin);
    if (savedUsers) setUsers(JSON.parse(savedUsers));
    if (savedWA) setWhatsappEnabled(savedWA === 'true');
    if (savedWATemplate) setWhatsappMessageTemplate(savedWATemplate);
    if (savedLogo) setShopLogo(savedLogo);
    
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    localStorage.setItem('committee_members', JSON.stringify(members));
    localStorage.setItem('committee_payments', JSON.stringify(payments));
    localStorage.setItem('committee_emergency', JSON.stringify(emergencyTransactions));
    localStorage.setItem('committee_ration', JSON.stringify(rationItems));
    localStorage.setItem('committee_theme', isDarkMode ? 'dark' : 'light');
    localStorage.setItem('committee_active_tab', activeTab);
    localStorage.setItem('committee_user_role', userRole || '');
    localStorage.setItem('committee_member_id', currentUserMemberId || '');
    localStorage.setItem('committee_admin_pin', adminPin);
    localStorage.setItem('committee_users', JSON.stringify(users));
    localStorage.setItem('committee_wa_enabled', whatsappEnabled.toString());
    localStorage.setItem('committee_wa_template', whatsappMessageTemplate);
    if (shopLogo) localStorage.setItem('committee_shop_logo', shopLogo);
  }, [members, payments, emergencyTransactions, rationItems, isDarkMode, activeTab, isInitialized, userRole, currentUserMemberId, adminPin, users, whatsappEnabled, whatsappMessageTemplate, shopLogo]);

  const isAdmin = userRole === 'admin';

  const filteredMembers = useMemo(() => {
    if (isAdmin || userRole === 'guest') return members;
    if (userRole === 'user' && currentUserMemberId) {
      return members.filter(m => m.id === currentUserMemberId);
    }
    return [];
  }, [members, isAdmin, userRole, currentUserMemberId]);

  const filteredPayments = useMemo(() => {
    let base = payments;
    if (!isAdmin && userRole === 'user' && currentUserMemberId) {
      base = payments.filter(p => p.memberId === currentUserMemberId);
    } else if (!isAdmin && userRole !== 'guest') {
      base = [];
    }

    return base.filter(p => {
      const matchesSearch = p.memberName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.month.toLowerCase().includes(searchQuery.toLowerCase());
      
      const today = new Date().toISOString().split('T')[0];
      const currentMonth = MONTHS[new Date().getMonth()];
      
      let matchesFilter = true;
      if (filterType === 'today') matchesFilter = p.date === today;
      else if (filterType === 'month') matchesFilter = p.month === currentMonth;
      else if (filterDate) matchesFilter = p.date === filterDate;

      const matchesMember = filterMemberId === 'all' || p.memberId === filterMemberId;
      const matchesMonth = filterMonth === 'all' || p.month === filterMonth;
      
      return matchesSearch && matchesFilter && matchesMember && matchesMonth;
    });
  }, [payments, isAdmin, userRole, currentUserMemberId, searchQuery, filterType, filterDate, filterMemberId, filterMonth]);

  const filteredEmergency = useMemo(() => {
    if (isAdmin || userRole === 'guest') return emergencyTransactions;
    if (userRole === 'user' && currentUserMemberId) {
      return emergencyTransactions.filter(t => t.memberId === currentUserMemberId);
    }
    return [];
  }, [emergencyTransactions, isAdmin, userRole, currentUserMemberId]);

  const filteredRation = useMemo(() => {
    if (isAdmin || userRole === 'guest') return rationItems;
    if (userRole === 'user' && currentUserMemberId) {
      return rationItems.filter(r => r.memberId === currentUserMemberId);
    }
    return [];
  }, [rationItems, isAdmin, userRole, currentUserMemberId]);

  const closeModal = () => {
    setShowMemberModal(false);
    setShowPaymentModal(false);
    setShowEmergencyModal(false);
    setShowRationModal(false);
    setShowHistoryModal(false);
    setEditingMember(null);
    setEditingEmergency(null);
    setEditingRation(null);
    setEditingPayment(null);
    setSelectedMemberHistory(null);
    setMemberPhotoPreview(null);
  };

  const handleResetData = () => {
    if (confirm('Are you sure you want to reset all data? This will delete all records and restore default members.')) {
      localStorage.clear();
      setMembers(DEFAULT_MEMBERS);
      setPayments([]);
      setEmergencyTransactions([]);
      setRationItems([]);
      setIsDarkMode(false);
      setActiveTab('dashboard');
      showToast('System reset to default settings.', 'info');
    }
  };

  // --- Calculations ---
  const totalCollected = useMemo(() => filteredPayments.reduce((sum, p) => sum + p.amount, 0), [filteredPayments]);
  const emergencyStats = useMemo(() => {
    const collected = emergencyTransactions
      .filter(t => t.type === 'contribution')
      .reduce((sum, t) => sum + t.amount, 0);
    const used = emergencyTransactions
      .filter(t => t.type === 'usage')
      .reduce((sum, t) => sum + t.amount, 0);
    return { 
      collected, 
      used, 
      balance: collected - used 
    };
  }, [emergencyTransactions]);

  const emergencyBalance = emergencyStats.balance;
  const totalRationCost = useMemo(() => filteredRation.reduce((sum, item) => sum + item.price, 0), [filteredRation]);

  const monthlyRationByMember = useMemo(() => {
    const currentMonth = MONTHS[new Date().getMonth()];
    const memberCosts: { [key: string]: { name: string, total: number } } = {};

    members.forEach(m => {
      memberCosts[m.id] = { name: m.name, total: 0 };
    });

    rationItems.forEach(item => {
      if (item.memberId && item.month === currentMonth) {
        if (memberCosts[item.memberId]) {
          memberCosts[item.memberId].total += item.price;
        }
      }
    });

    return Object.values(memberCosts)
      .filter(m => m.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [members, rationItems]);

  // --- Handlers ---
  const handleAddMember = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!isAdmin) {
      const pin = window.prompt('Enter Admin PIN to confirm action:');
      if (pin !== adminPin && !users.find(u => u.pin === pin && u.role === 'admin')) {
        showToast('Unauthorized! Invalid PIN.', 'error');
        return;
      }
      setUserRole('admin');
    }
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const phone = formData.get('phone') as string;
    const address = formData.get('address') as string;

    if (!name || !phone || !address) {
      showToast('Please fill all required fields!', 'error');
      return;
    }

    const newMember: Member = {
      id: editingMember?.id || Math.random().toString(36).substr(2, 9),
      name,
      phone,
      address,
      photo: memberPhotoPreview || editingMember?.photo,
      createdAt: editingMember?.createdAt || new Date().toISOString(),
    };

    if (editingMember) {
      setMembers(members.map(m => m.id === editingMember.id ? newMember : m));
      showToast('Member updated successfully!');
    } else {
      setMembers([...members, newMember]);
      showToast('New member added successfully!');
    }
    
    e.currentTarget.reset();
    closeModal();
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMemberPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const formatWhatsAppMessage = (template: string, memberName: string, month: string, amount: number, date: string) => {
    return template
      .replace(/\[Member Name\]/g, memberName)
      .replace(/\[Month\]/g, month)
      .replace(/\[Amount\]/g, amount.toString())
      .replace(/\[Date\]/g, date);
  };

  const handleAddPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!isAdmin) {
      const pin = window.prompt('Enter Admin PIN to confirm action:');
      if (pin !== adminPin && !users.find(u => u.pin === pin && u.role === 'admin')) {
        showToast('Unauthorized! Invalid PIN.', 'error');
        return;
      }
      setUserRole('admin');
    }
    const formData = new FormData(e.currentTarget);
    const memberId = formData.get('memberId') as string;
    const amount = Number(formData.get('amount'));
    const month = formData.get('month') as string;
    const date = formData.get('date') as string;

    if (!memberId || !amount || !month || !date) {
      showToast('Please fill all payment details!', 'error');
      return;
    }

    const member = members.find(m => m.id === memberId);
    
    const newPayment: Payment = {
      id: editingPayment?.id || Math.random().toString(36).substr(2, 9),
      memberId,
      memberName: member?.name || 'Unknown',
      month,
      day: formData.get('day') as string,
      date,
      amount,
    };

    if (editingPayment) {
      setPayments(payments.map(p => p.id === editingPayment.id ? newPayment : p));
      showToast('Payment record updated successfully!');
    } else {
      setPayments([newPayment, ...payments]);
      showToast('Payment record added successfully!');
      
      // WhatsApp Notification Logic
      if (whatsappEnabled && member?.phone) {
        const message = formatWhatsAppMessage(whatsappMessageTemplate, member.name, month, amount, date);
        const waUrl = `https://wa.me/${member.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
        window.open(waUrl, '_blank');
      }
    }
    
    e.currentTarget.reset();
    closeModal();
  };

  const handleEmergencyTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!isAdmin) {
      const pin = window.prompt('Enter Admin PIN to confirm action:');
      if (pin !== adminPin && !users.find(u => u.pin === pin && u.role === 'admin')) {
        showToast('Unauthorized! Invalid PIN.', 'error');
        return;
      }
      setUserRole('admin');
    }
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    const reason = formData.get('reason') as string;
    
    if (!amount || !reason) {
      showToast('Please enter amount and reason!', 'error');
      return;
    }

    if (emergencyType === 'usage' && amount > (emergencyBalance + (editingEmergency?.type === 'usage' ? editingEmergency.amount : 0))) {
      showToast('Insufficient emergency fund balance!', 'error');
      return;
    }

    const newTransaction: EmergencyTransaction = {
      id: editingEmergency?.id || Math.random().toString(36).substr(2, 9),
      type: emergencyType,
      amount,
      reason,
      date: editingEmergency?.date || new Date().toISOString().split('T')[0],
      memberId: formData.get('memberId') as string || undefined,
    };

    if (editingEmergency) {
      setEmergencyTransactions(emergencyTransactions.map(t => t.id === editingEmergency.id ? newTransaction : t));
      showToast('Transaction updated!');
    } else {
      setEmergencyTransactions([newTransaction, ...emergencyTransactions]);
      showToast(emergencyType === 'contribution' ? 'Contribution added!' : 'Fund usage recorded!');
    }
    
    e.currentTarget.reset();
    closeModal();
  };

  const handleAddRation = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!isAdmin) {
      const pin = window.prompt('Enter Admin PIN to confirm action:');
      if (pin !== adminPin && !users.find(u => u.pin === pin && u.role === 'admin')) {
        showToast('Unauthorized! Invalid PIN.', 'error');
        return;
      }
      setUserRole('admin');
    }
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const quantity = formData.get('quantity') as string;
    const price = Number(formData.get('price'));

    if (!name || !quantity || !price) {
      showToast('Please fill all ration item fields!', 'error');
      return;
    }

    const newItem: RationItem = {
      id: editingRation?.id || Math.random().toString(36).substr(2, 9),
      name,
      quantity,
      price,
      memberId: formData.get('memberId') as string || undefined,
      date: editingRation?.date || new Date().toISOString().split('T')[0],
      month: editingRation?.month || MONTHS[new Date().getMonth()],
      day: editingRation?.day || DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1],
    };

    if (editingRation) {
      setRationItems(rationItems.map(r => r.id === editingRation.id ? newItem : r));
      showToast('Ration item updated!');
    } else {
      setRationItems([...rationItems, newItem]);
      showToast('Ration item added successfully!');
    }
    
    e.currentTarget.reset();
    closeModal();
  };

  const deleteItem = (id: string, type: 'member' | 'payment' | 'emergency' | 'ration') => {
    if (!isAdmin) {
      const pin = window.prompt('Enter Admin PIN to confirm deletion:');
      if (pin !== adminPin && !users.find(u => u.pin === pin && u.role === 'admin')) {
        showToast('Unauthorized! Invalid PIN.', 'error');
        return;
      }
      setUserRole('admin');
    }

    if (!window.confirm('Are you sure you want to delete this record permanently?')) return;
    
    switch (type) {
      case 'member': 
        setMembers(members.filter(m => m.id !== id)); 
        showToast('Member removed.');
        break;
      case 'payment': 
        setPayments(payments.filter(p => p.id !== id)); 
        showToast('Payment record deleted.');
        break;
      case 'emergency': 
        setEmergencyTransactions(emergencyTransactions.filter(t => t.id !== id)); 
        showToast('Transaction removed.');
        break;
      case 'ration': 
        setRationItems(rationItems.filter(r => r.id !== id)); 
        showToast('Ration item removed.');
        break;
    }
  };


  // --- History Calculation ---
  const memberHistory = useMemo(() => {
    if (!selectedMemberHistory) return [];

    const memberPayments = payments
      .filter(p => p.memberId === selectedMemberHistory.id)
      .map(p => ({ ...p, type: 'payment' as const, sortDate: p.date }));

    const memberEmergency = emergencyTransactions
      .filter(t => t.memberId === selectedMemberHistory.id)
      .map(t => ({ 
        id: t.id, 
        amount: t.amount, 
        date: t.date, 
        month: MONTHS[new Date(t.date).getMonth()],
        type: 'emergency' as const, 
        reason: t.reason,
        transactionType: t.type,
        sortDate: t.date 
      }));

    const memberRation = rationItems
      .filter(r => r.memberId === selectedMemberHistory.id)
      .map(r => ({ 
        id: r.id, 
        amount: r.price, 
        date: r.date || '', 
        month: r.month || '',
        type: 'ration' as const, 
        name: r.name,
        quantity: r.quantity,
        sortDate: r.date || '' 
      }));

    const combined = [...memberPayments, ...memberEmergency, ...memberRation]
      .sort((a, b) => new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime());

    return combined.filter(item => {
      const matchesType = historyFilterType === 'all' || item.type === historyFilterType;
      const matchesMonth = historyFilterMonth === 'all' || item.month === historyFilterMonth;
      return matchesType && matchesMonth;
    });
  }, [selectedMemberHistory, payments, emergencyTransactions, rationItems, historyFilterType, historyFilterMonth]);

  const memberStats = useMemo(() => {
    if (!selectedMemberHistory) return { paid: 0, emergencyUsed: 0, rationUsed: 0, totalUsed: 0 };
    
    const paid = payments
      .filter(p => p.memberId === selectedMemberHistory.id)
      .reduce((sum, p) => sum + p.amount, 0);
    
    const emergencyUsed = emergencyTransactions
      .filter(t => t.memberId === selectedMemberHistory.id && t.type === 'usage')
      .reduce((sum, t) => sum + t.amount, 0);
      
    const rationUsed = rationItems
      .filter(r => r.memberId === selectedMemberHistory.id)
      .reduce((sum, r) => sum + r.price, 0);

    return { 
      paid, 
      emergencyUsed, 
      rationUsed, 
      totalUsed: emergencyUsed + rationUsed 
    };
  }, [selectedMemberHistory, payments, emergencyTransactions, rationItems]);

  const handlePrint = () => {
    window.print();
  };

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const pin = formData.get('pin');
    const phone = formData.get('phone');

    if (pin === adminPin) {
      setUserRole('admin');
      setCurrentUserMemberId(null);
      showToast('Admin login successful!');
    } else {
      const user = users.find(u => u.pin === pin);
      if (user) {
        setUserRole(user.role);
        setCurrentUserMemberId(null);
        showToast(`${user.role === 'admin' ? 'Admin' : 'User'} login successful!`);
      } else if (phone) {
        const member = members.find(m => m.phone === phone);
        if (member) {
          setUserRole('user');
          setCurrentUserMemberId(member.id);
          showToast(`Welcome, ${member.name}!`);
        } else {
          showToast('Phone number not found!', 'error');
        }
      } else {
        showToast('Invalid credentials!', 'error');
      }
    }
  };

  const handleGuestLogin = () => {
    setUserRole('guest');
    setCurrentUserMemberId(null);
    showToast('Viewing as Guest');
  };

  const handleUpdatePin = () => {
    if (oldPinInput !== adminPin) {
      showToast('Current PIN is incorrect!', 'error');
      return;
    }
    if (newPinInput.length !== 4) {
      showToast('New PIN must be 4 digits!', 'error');
      return;
    }
    setAdminPin(newPinInput);
    setOldPinInput('');
    setNewPinInput('');
    showToast('Admin PIN updated successfully!');
  };

  const handleCreateUser = () => {
    if (!newUserName || !newUserPin) {
      showToast('Please fill all user fields!', 'error');
      return;
    }
    if (newUserPin.length !== 4) {
      showToast('User PIN must be 4 digits!', 'error');
      return;
    }
    const newUser = {
      id: Date.now().toString(),
      name: newUserName,
      role: newUserRole,
      pin: newUserPin
    };
    setUsers([...users, newUser]);
    setNewUserName('');
    setNewUserPin('');
    showToast('User created successfully!');
  };

  const handleDeleteUser = (id: string) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      setUsers(users.filter(u => u.id !== id));
      showToast('User deleted.');
    }
  };

  const handleLogout = () => {
    setUserRole(null);
    setCurrentUserMemberId(null);
    localStorage.removeItem('committee_user_role');
    localStorage.removeItem('committee_member_id');
    setActiveTab('dashboard');
    showToast('Logged out successfully');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setShopLogo(reader.result as string);
        showToast('Shop logo updated!');
      };
      reader.readAsDataURL(file);
    }
  };

  const printReceipt = (payment: Payment) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <html>
        <head>
          <title>Payment Receipt - ${payment.memberName}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #333; }
            .receipt { border: 2px solid #eee; padding: 30px; border-radius: 15px; max-width: 500px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px; }
            .logo { width: 80px; height: 80px; border-radius: 15px; margin-bottom: 10px; }
            .row { display: flex; justify-content: space-between; margin-bottom: 10px; }
            .label { font-weight: bold; color: #666; }
            .value { font-weight: bold; }
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #999; border-top: 1px solid #eee; padding-top: 15px; }
            .amount { font-size: 24px; color: #2563eb; font-weight: 900; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="header">
              ${shopLogo ? `<img src="${shopLogo}" class="logo" />` : ''}
              <h2>SmartCommittee Pro</h2>
              <p>Payment Receipt</p>
            </div>
            <div class="row">
              <span class="label">Member Name:</span>
              <span class="value">${payment.memberName}</span>
            </div>
            <div class="row">
              <span class="label">Month:</span>
              <span class="value">${payment.month}</span>
            </div>
            <div class="row">
              <span class="label">Date:</span>
              <span class="value">${payment.date}</span>
            </div>
            <div class="row" style="margin-top: 20px;">
              <span class="label">Amount Paid:</span>
              <span class="amount">Rs. ${payment.amount.toLocaleString()}</span>
            </div>
            <div class="footer">
              <p>Thank you for your payment!</p>
              <p>Generated on ${new Date().toLocaleString()}</p>
            </div>
          </div>
          <script>window.print(); setTimeout(() => window.close(), 500);</script>
        </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const downloadInvoice = async (payment: Payment) => {
    const invoiceElement = document.createElement('div');
    invoiceElement.style.position = 'absolute';
    invoiceElement.style.left = '-9999px';
    invoiceElement.style.top = '-9999px';
    invoiceElement.style.width = '500px';
    invoiceElement.style.padding = '40px';
    invoiceElement.style.background = 'white';
    invoiceElement.style.fontFamily = 'sans-serif';
    invoiceElement.style.color = '#333';

    invoiceElement.innerHTML = `
      <div style="border: 2px solid #eee; padding: 30px; border-radius: 15px; position: relative; overflow: hidden;">
        <div style="text-align: center; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px;">
          ${shopLogo ? `<img src="${shopLogo}" style="width: 80px; height: 80px; border-radius: 15px; margin-bottom: 10px;" />` : ''}
          <h2 style="margin: 0; color: #1e293b;">SmartCommittee Pro</h2>
          <p style="margin: 5px 0; color: #64748b; font-weight: 600;">OFFICIAL PAYMENT RECEIPT</p>
        </div>
        
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
          <span style="color: #64748b; font-weight: 600;">Member Name:</span>
          <span style="font-weight: 800; color: #1e293b;">${payment.memberName}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
          <span style="color: #64748b; font-weight: 600;">Month:</span>
          <span style="font-weight: 800; color: #1e293b;">${payment.month}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
          <span style="color: #64748b; font-weight: 600;">Date:</span>
          <span style="font-weight: 800; color: #1e293b;">${payment.date}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
          <span style="color: #64748b; font-weight: 600;">Transaction ID:</span>
          <span style="font-weight: 800; color: #1e293b;">#${payment.id.slice(-8).toUpperCase()}</span>
        </div>

        <div style="margin-top: 30px; padding: 20px; background: #f8fafc; border-radius: 12px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 14px; font-weight: 700; color: #64748b;">TOTAL AMOUNT PAID</span>
          <span style="font-size: 28px; color: #059669; font-weight: 900;">Rs. ${payment.amount.toLocaleString()}</span>
        </div>

        <div style="position: absolute; bottom: 40px; right: 40px; transform: rotate(-15deg); border: 4px solid #ef4444; color: #ef4444; padding: 5px 15px; border-radius: 8px; font-weight: 900; font-size: 24px; opacity: 0.6; text-transform: uppercase; letter-spacing: 2px;">
          PAID
        </div>

        <div style="text-align: center; margin-top: 40px; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 20px;">
          <p style="margin: 0;">Thank you for your contribution to the committee!</p>
          <p style="margin: 5px 0;">Generated on ${new Date().toLocaleString()}</p>
        </div>
      </div>
    `;

    document.body.appendChild(invoiceElement);
    
    try {
      const canvas = await html2canvas(invoiceElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: null
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice_${payment.memberName}_${payment.month}.pdf`);
      showToast('Invoice downloaded successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      showToast('Failed to generate PDF', 'error');
    } finally {
      document.body.removeChild(invoiceElement);
    }
  };

  const downloadHistory = async (member: Member, period: 'month' | 'specific' | 'year', specificMonth?: string) => {
    const historyElement = document.createElement('div');
    historyElement.style.position = 'absolute';
    historyElement.style.left = '-9999px';
    historyElement.style.top = '-9999px';
    historyElement.style.width = '800px';
    historyElement.style.padding = '50px';
    historyElement.style.background = 'white';
    historyElement.style.fontFamily = 'sans-serif';

    let filteredHistory = payments.filter(p => p.memberId === member.id);
    let title = `Payment History - ${member.name}`;

    if (period === 'month') {
      const currentMonth = MONTHS[new Date().getMonth()];
      filteredHistory = filteredHistory.filter(p => p.month === currentMonth);
      title = `${currentMonth} Payment Report - ${member.name}`;
    } else if (period === 'specific' && specificMonth) {
      filteredHistory = filteredHistory.filter(p => p.month === specificMonth);
      title = `${specificMonth} Payment Report - ${member.name}`;
    } else if (period === 'year') {
      const currentYear = new Date().getFullYear();
      filteredHistory = filteredHistory.filter(p => p.date.includes(currentYear.toString()));
      title = `${currentYear} Annual Statement - ${member.name}`;
    }

    const totalAmount = filteredHistory.reduce((sum, p) => sum + p.amount, 0);

    historyElement.innerHTML = `
      <div style="padding: 20px; border: 1px solid #e2e8f0; border-radius: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px;">
          <div>
            <h1 style="margin: 0; color: #1e293b; font-size: 28px;">SmartCommittee Pro</h1>
            <p style="margin: 5px 0; color: #64748b; font-weight: 600;">${title}</p>
          </div>
          ${shopLogo ? `<img src="${shopLogo}" style="width: 70px; height: 70px; border-radius: 12px;" />` : ''}
        </div>

        <div style="margin-bottom: 30px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
          <div style="background: #f8fafc; padding: 15px; border-radius: 12px;">
            <p style="margin: 0; font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 700;">Member Details</p>
            <p style="margin: 5px 0; font-weight: 800; color: #1e293b;">${member.name}</p>
            <p style="margin: 0; font-size: 13px; color: #64748b;">${member.phone}</p>
          </div>
          <div style="background: #f0fdf4; padding: 15px; border-radius: 12px; text-align: right;">
            <p style="margin: 0; font-size: 12px; color: #166534; text-transform: uppercase; font-weight: 700;">Total Contributions</p>
            <p style="margin: 5px 0; font-size: 24px; font-weight: 900; color: #15803d;">Rs. ${totalAmount.toLocaleString()}</p>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
          <thead>
            <tr style="background: #f1f5f9; text-align: left;">
              <th style="padding: 12px; border-bottom: 2px solid #e2e8f0; color: #475569; font-size: 13px;">Date</th>
              <th style="padding: 12px; border-bottom: 2px solid #e2e8f0; color: #475569; font-size: 13px;">Month</th>
              <th style="padding: 12px; border-bottom: 2px solid #e2e8f0; color: #475569; font-size: 13px;">Day</th>
              <th style="padding: 12px; border-bottom: 2px solid #e2e8f0; color: #475569; font-size: 13px; text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${filteredHistory.map(p => `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 12px; color: #1e293b; font-weight: 500;">${p.date}</td>
                <td style="padding: 12px; color: #475569;">${p.month}</td>
                <td style="padding: 12px; color: #475569;">${p.day}</td>
                <td style="padding: 12px; color: #1e293b; font-weight: 700; text-align: right;">Rs. ${p.amount.toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="text-align: center; font-size: 12px; color: #94a3b8; margin-top: 50px;">
          <p>This is a computer-generated statement.</p>
          <p>Generated on ${new Date().toLocaleString()}</p>
        </div>
      </div>
    `;

    document.body.appendChild(historyElement);

    try {
      const canvas = await html2canvas(historyElement, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Statement_${member.name}_${period}.pdf`);
      showToast('History statement downloaded!');
    } catch (error) {
      console.error('Error generating history PDF:', error);
      showToast('Failed to generate history PDF', 'error');
    } finally {
      document.body.removeChild(historyElement);
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ 
            duration: 1, 
            ease: [0, 0.71, 0.2, 1.01],
            scale: {
              type: "spring",
              damping: 12,
              stiffness: 100,
              restDelta: 0.001
            }
          }}
          className="flex flex-col items-center gap-6"
        >
          <div className="relative">
            <motion.div
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.6, 0.3]
              }}
              transition={{ 
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute inset-0 bg-blue-600/30 blur-3xl rounded-full"
            />
            <img 
              src="logo.png" 
              alt="SmartCommittee Pro Logo" 
              className="w-48 h-48 object-contain relative z-10 drop-shadow-2xl"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/smartpos/200';
              }}
            />
          </div>
          <div className="flex flex-col items-center gap-2">
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">SmartCommittee Pro</h2>
            <div className="w-64 h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mt-4">
              <motion.div 
                className="h-full bg-blue-600"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 2.5, ease: "easeInOut" }}
              />
            </div>
            <p className="text-sm font-black text-slate-400 uppercase tracking-[0.3em] mt-4">System Initializing</p>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!userRole && isInitialized) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl p-8 border border-slate-100 dark:border-slate-800"
        >
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-blue-200 dark:shadow-none">
              {shopLogo ? (
                <img src={shopLogo} alt="Logo" className="w-16 h-16 object-contain" referrerPolicy="no-referrer" />
              ) : (
                <CheckCircle2 size={40} />
              )}
            </div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white">SmartCommittee</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2">Select your access level</p>
          </div>

          <div className="space-y-6">
            {/* Admin Login */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                <Shield size={16} className="text-blue-600" />
                Admin Access
              </h3>
              <form onSubmit={handleLogin} className="flex gap-2">
                <input 
                  type="password" 
                  name="pin" 
                  placeholder="PIN" 
                  maxLength={4}
                  className="flex-1 px-4 py-3 bg-white dark:bg-slate-900 border-none rounded-xl focus:ring-2 focus:ring-blue-500 text-center text-xl tracking-[0.5em] dark:text-white"
                />
                <button type="submit" className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all active:scale-95">
                  Login
                </button>
              </form>
            </div>

            {/* Member Login */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                <Users size={16} className="text-green-600" />
                Member Access
              </h3>
              <form onSubmit={handleLogin} className="flex gap-2">
                <input 
                  type="text" 
                  name="phone" 
                  placeholder="Phone Number" 
                  className="flex-1 px-4 py-3 bg-white dark:bg-slate-900 border-none rounded-xl focus:ring-2 focus:ring-green-500 text-sm dark:text-white"
                />
                <button type="submit" className="px-6 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-all active:scale-95">
                  Login
                </button>
              </form>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-800"></div></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-white dark:bg-slate-900 px-2 text-slate-400">Or</span></div>
            </div>

            <button 
              onClick={handleGuestLogin}
              className="w-full py-4 border-2 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              Continue as Guest (View Only)
              <ChevronRight size={18} />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // --- Components ---
  const SidebarItem = ({ id, icon: Icon, label }: { id: typeof activeTab, icon: any, label: string }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all w-full min-h-[48px] active:scale-[0.98] ${
        activeTab === id 
          ? 'bg-slate-900 text-white shadow-lg' 
          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
      }`}
    >
      <Icon size={20} fill={activeTab === id ? "currentColor" : "none"} />
      <span className="font-bold">{label}</span>
    </button>
  );

  const NavButton = ({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) => (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 p-2 min-w-[64px] transition-all ${active ? 'text-blue-600' : 'text-slate-400'}`}
    >
      <Icon size={20} />
      <span className="text-[10px] font-bold uppercase tracking-tighter">{label}</span>
    </button>
  );

  const StatCard = ({ icon: Icon, label, value, color }: { icon: any, label: string, value: string, color: string }) => (
    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl shadow-md hover:shadow-xl border border-slate-100 dark:border-slate-800 flex items-center gap-4 transition-all duration-300 hover:scale-[1.02]">
      <div className={`p-3.5 rounded-xl ${color} bg-opacity-10 flex-shrink-0`}>
        <Icon className={color.replace('bg-', 'text-')} size={24} />
      </div>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate font-medium">{label}</p>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">{value}</h3>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-slate-950' : 'bg-slate-50'} transition-colors duration-300 font-sans`}>
      {/* --- Toast Notification --- */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className={`fixed bottom-24 left-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border ${
              toast.type === 'success' ? 'bg-slate-900 border-slate-800 text-white' : 
              toast.type === 'error' ? 'bg-rose-600 border-rose-500 text-white' : 
              'bg-blue-600 border-blue-500 text-white'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 size={20} fill="currentColor" /> : <Info size={20} fill="currentColor" />}
            <span className="font-bold text-sm">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Header --- */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-2">
          <img 
            src={shopLogo || 'logo.png'} 
            alt="Logo" 
            className="w-10 h-10 rounded-lg object-cover shadow-sm" 
            referrerPolicy="no-referrer"
            onError={(e) => (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/smartpos/200'}
          />
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tighter">
            SmartCommittee <span className="text-blue-600">Pro</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-3">
          {isAdmin && (
            <button 
              onClick={handleResetData}
              className="p-2 rounded-full hover:bg-rose-50 dark:hover:bg-rose-900/20 text-slate-400 hover:text-rose-600 transition-colors"
              title="Reset All Data"
            >
              <Trash2 size={20} />
            </button>
          )}
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-xs">
              SK
            </div>
            <span className="hidden sm:inline text-sm font-medium text-slate-700 dark:text-slate-300">Sana Ullah</span>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* --- Sidebar --- */}
        <aside className="hidden lg:flex flex-col w-64 h-[calc(100vh-64px)] sticky top-16 border-r border-slate-200 dark:border-slate-800 p-4 gap-2 print:hidden">
          <SidebarItem id="dashboard" icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem id="members" icon={Users} label="Members" />
          <SidebarItem id="committee" icon={Wallet} label="Committee" />
          <SidebarItem id="emergency" icon={PlusSquare} label="Emergency Fund" />
          <SidebarItem id="ration" icon={ShoppingBag} label="Ration System" />
          <SidebarItem id="settings" icon={Settings} label="Settings" />
          
          <div className="mt-auto p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
            <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold uppercase tracking-wider mb-1">Status</p>
            <p className="text-sm text-slate-700 dark:text-slate-300">System Online</p>
            <div className="mt-2 w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-blue-600 h-full w-3/4" />
            </div>
          </div>
        </aside>

        {/* --- Main Content --- */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Welcome Back!</h2>
                    <p className="text-slate-500 dark:text-slate-400">Here's what's happening with your committee today.</p>
                  </div>
                  <div className="flex gap-2">
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-100 dark:border-blue-800">
                      <Info size={14} />
                      <span>Tip: Click any card to see details</span>
                    </div>
                    <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm">
                      <Printer size={18} />
                      <span>Print Report</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-4 sm:gap-6">
                  <div className="col-span-12 sm:col-span-6 lg:col-span-4">
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl shadow-md hover:shadow-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between transition-all duration-300 hover:scale-[1.02]">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-900 dark:text-white shadow-sm">
                          <Users size={24} fill="currentColor" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Members</p>
                          <h3 className="text-2xl font-black text-slate-900 dark:text-white">{filteredMembers.length}</h3>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-span-12 sm:col-span-6 lg:col-span-4">
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl shadow-md hover:shadow-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between transition-all duration-300 hover:scale-[1.02]">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-900 dark:text-white shadow-sm">
                          <Wallet size={24} fill="currentColor" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Collected</p>
                          <h3 className="text-2xl font-black text-slate-900 dark:text-white">{formatCurrency(totalCollected)}</h3>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-span-12 sm:col-span-12 lg:col-span-4">
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl shadow-md hover:shadow-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between transition-all duration-300 hover:scale-[1.02]">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-900 dark:text-white shadow-sm">
                          <PlusSquare size={24} fill="currentColor" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Emergency Fund</p>
                          <h3 className="text-2xl font-black text-slate-900 dark:text-white">{formatCurrency(emergencyBalance)}</h3>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-6 sm:gap-8">
                  {/* Recent Activity */}
                  <div className="col-span-12 xl:col-span-7 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <History size={20} className="text-blue-600" />
                        Recent Payments
                      </h3>
                      <button onClick={() => setActiveTab('committee')} className="text-blue-600 text-sm font-medium hover:underline">View All</button>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredPayments.slice(0, 5).map(payment => {
                        const member = members.find(m => m.id === payment.memberId);
                        return (
                          <div key={payment.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                            <div className="flex items-center gap-3">
                              {member?.photo ? (
                                <img src={member.photo} alt={payment.memberName} className="w-10 h-10 rounded-full object-cover border-2 border-slate-100 dark:border-slate-700" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400">
                                  <Wallet size={18} />
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-slate-900 dark:text-white">{payment.memberName}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{payment.month} • {payment.date}</p>
                              </div>
                            </div>
                            <p className="font-bold text-emerald-600">+{formatCurrency(payment.amount)}</p>
                          </div>
                        );
                      })}
                      {payments.length === 0 && (
                        <div className="p-8 text-center text-slate-500 dark:text-slate-400">No recent payments found.</div>
                      )}
                    </div>
                  </div>

                  {/* Ration Summary */}
                  <div className="col-span-12 xl:col-span-5 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <ShoppingBag size={20} className="text-indigo-600" />
                        Ration Inventory
                      </h3>
                      <p className="text-sm font-bold text-indigo-600">Total: {formatCurrency(totalRationCost)}</p>
                    </div>
                    <div className="p-6">
                      <div className="space-y-4">
                        {filteredRation.slice(0, 4).map(item => (
                          <div key={item.id} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 rounded-full bg-indigo-600" />
                              <span className="text-slate-700 dark:text-slate-300">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-sm text-slate-500 dark:text-slate-400">{item.quantity}</span>
                              <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(item.price)}</span>
                            </div>
                          </div>
                        ))}
                        {rationItems.length === 0 && (
                          <div className="text-center py-4 text-slate-500 dark:text-slate-400">No ration items added yet.</div>
                        )}
                        {rationItems.length > 4 && (
                          <button onClick={() => setActiveTab('ration')} className="w-full py-2 text-center text-sm text-slate-500 hover:text-indigo-600 transition-colors">
                            View {rationItems.length - 4} more items...
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'members' && (
              <motion.div 
                key="members"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Members Directory</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Manage all committee members and their profiles.</p>
                  </div>
                  {isAdmin && (
                    <button 
                      onClick={() => { setEditingMember(null); setShowMemberModal(true); }}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 dark:shadow-none"
                    >
                      <Plus size={18} />
                      <span>Add Member</span>
                    </button>
                  )}
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800/50">
                        <tr>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Member Name</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Phone Number</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Address</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Joined Date</th>
                          {isAdmin && <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Actions</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredMembers.map(member => (
                          <tr 
                            key={member.id} 
                            onClick={() => { setSelectedMemberHistory(member); setShowHistoryModal(true); }}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group cursor-pointer"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                {member.photo ? (
                                  <img src={member.photo} alt={member.name} className="w-10 h-10 rounded-full object-cover border-2 border-blue-100 dark:border-blue-900" referrerPolicy="no-referrer" />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold text-sm">
                                    {member.name.charAt(0)}
                                  </div>
                                )}
                                <span className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">{member.name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{member.phone}</td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">{member.address}</td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{new Date(member.createdAt).toLocaleDateString()}</td>
                            {isAdmin && (
                              <td className="px-6 py-4 text-right space-x-2">
                                <button 
                                  onClick={() => { setSelectedMemberHistory(member); setShowHistoryModal(true); }}
                                  className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                                  title="View History"
                                >
                                  <History size={18} />
                                </button>
                                <button 
                                  onClick={() => { setEditingMember(member); setShowMemberModal(true); }}
                                  className="p-2 text-blue-600 hover:text-blue-700 transition-colors"
                                  title="Edit Member"
                                >
                                  <Edit3 size={18} />
                                </button>
                                <button 
                                  onClick={() => deleteItem(member.id, 'member')}
                                  className="p-2 text-rose-600 hover:text-rose-700 transition-colors"
                                  title="Delete Member"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'committee' && (
              <motion.div 
                key="committee"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Monthly Committee Records</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Track monthly payments and filter through history.</p>
                  </div>
                  {isAdmin && (
                    <button 
                      onClick={() => setShowPaymentModal(true)}
                      className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 dark:shadow-none"
                    >
                      <Plus size={18} />
                      <span>Add Payment</span>
                    </button>
                  )}
                </div>

                {/* Filters */}
                <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input 
                        type="text" 
                        placeholder="Live search by name or month..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white text-base"
                      />
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-hide">
                      <button 
                        onClick={() => { setFilterType('today'); setFilterDate(''); setFilterMemberId('all'); setFilterMonth('all'); }}
                        className={`whitespace-nowrap px-5 py-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 min-h-[48px] ${filterType === 'today' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-none' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'}`}
                      >
                        <Calendar size={16} />
                        Today
                      </button>
                      <button 
                        onClick={() => { setFilterType('month'); setFilterDate(''); setFilterMemberId('all'); setFilterMonth('all'); }}
                        className={`whitespace-nowrap px-5 py-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 min-h-[48px] ${filterType === 'month' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-none' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'}`}
                      >
                        <Calendar size={16} />
                        This Month
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="col-span-12 md:col-span-4 flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Member</span>
                      <select 
                        value={filterMemberId}
                        onChange={(e) => setFilterMemberId(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm dark:text-white focus:ring-2 focus:ring-blue-500 min-h-[48px]"
                      >
                        <option value="all">All Members</option>
                        {filteredMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>

                    <div className="col-span-12 md:col-span-4 flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Month</span>
                      <select 
                        value={filterMonth}
                        onChange={(e) => setFilterMonth(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm dark:text-white focus:ring-2 focus:ring-blue-500 min-h-[48px]"
                      >
                        <option value="all">All Months</option>
                        {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>

                    <div className="col-span-12 md:col-span-3 flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">Specific Date</span>
                      <input 
                        type="date" 
                        value={filterDate}
                        onChange={(e) => { setFilterDate(e.target.value); setFilterType('all'); }}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm dark:text-white focus:ring-2 focus:ring-blue-500 min-h-[48px]"
                      />
                    </div>

                    <div className="col-span-12 md:col-span-1 flex items-end justify-center md:justify-end pb-1">
                      <button 
                        onClick={() => {
                          setSearchQuery('');
                          setFilterDate('');
                          setFilterType('all');
                          setFilterMemberId('all');
                          setFilterMonth('all');
                        }}
                        className="w-full md:w-12 h-12 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-600 rounded-xl transition-colors"
                        title="Reset Filters"
                      >
                        <X size={20} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800/50">
                        <tr>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Member</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Month</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Day</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Amount</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredPayments.map(payment => (
                          <tr key={payment.id} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                            <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{payment.memberName}</td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{payment.month}</td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{payment.day}</td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{payment.date}</td>
                            <td className="px-6 py-4 font-bold text-emerald-600">{formatCurrency(payment.amount)}</td>
                            <td className="px-6 py-4 text-right space-x-2">
                              <button 
                                onClick={() => {
                                  const message = formatWhatsAppMessage(whatsappMessageTemplate, payment.memberName, payment.month, payment.amount, payment.date);
                                  const member = members.find(m => m.id === payment.memberId);
                                  const phone = member?.phone.replace(/\D/g, '') || '';
                                  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
                                }}
                                className="p-2 text-emerald-600 hover:text-emerald-700 transition-colors"
                                title="Send WhatsApp Invoice"
                              >
                                <MessageSquare size={18} fill="currentColor" />
                              </button>
                              <button 
                                onClick={() => downloadInvoice(payment)}
                                className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                                title="Download Invoice"
                              >
                                <Download size={18} fill="currentColor" />
                              </button>
                              {isAdmin && (
                                <>
                                  <button 
                                    onClick={() => { setEditingPayment(payment); setShowPaymentModal(true); }}
                                    className="p-2 text-blue-600 hover:text-blue-700 transition-colors"
                                    title="Edit Payment"
                                  >
                                    <Edit3 size={18} />
                                  </button>
                                  <button 
                                    onClick={() => deleteItem(payment.id, 'payment')}
                                    className="p-2 text-rose-600 hover:text-rose-700 transition-colors"
                                    title="Delete Payment"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredPayments.length === 0 && (
                    <div className="p-12 text-center">
                      <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                        <Search size={32} />
                      </div>
                      <p className="text-slate-500 dark:text-slate-400">No records found matching your criteria.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'emergency' && (
              <motion.div 
                key="emergency"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Emergency Fund Management</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Funds reserved for urgent needs and contributions.</p>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <button 
                        onClick={() => { setEmergencyType('contribution'); setShowEmergencyModal(true); }}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 dark:shadow-none"
                      >
                        <Plus size={18} />
                        <span>Add Contribution</span>
                      </button>
                      <button 
                        onClick={() => { setEmergencyType('usage'); setShowEmergencyModal(true); }}
                        className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200 dark:shadow-none"
                      >
                        <AlertCircle size={18} />
                        <span>Use Fund</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 p-6 rounded-3xl text-white shadow-xl shadow-emerald-200 dark:shadow-none">
                      <p className="text-emerald-100 text-xs font-bold uppercase tracking-wider mb-1">Total Collected</p>
                      <h3 className="text-3xl font-black">{formatCurrency(emergencyStats.collected)}</h3>
                      <TrendingUp size={24} className="mt-4 opacity-40" />
                    </div>
                    <div className="bg-gradient-to-br from-rose-500 to-rose-700 p-6 rounded-3xl text-white shadow-xl shadow-rose-200 dark:shadow-none">
                      <p className="text-rose-100 text-xs font-bold uppercase tracking-wider mb-1">Total Used</p>
                      <h3 className="text-3xl font-black">{formatCurrency(emergencyStats.used)}</h3>
                      <Download size={24} className="mt-4 opacity-40" />
                    </div>
                    <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-6 rounded-3xl text-white shadow-xl shadow-blue-200 dark:shadow-none border-4 border-white/20">
                      <p className="text-blue-100 text-xs font-bold uppercase tracking-wider mb-1">Remaining Balance</p>
                      <h3 className="text-3xl font-black">{formatCurrency(emergencyStats.balance)}</h3>
                      <Wallet size={24} className="mt-4 opacity-40" />
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="font-bold text-slate-900 dark:text-white">Transaction History</h3>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEmergency.map(transaction => (
                      <div key={transaction.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${transaction.type === 'contribution' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400'}`}>
                            {transaction.type === 'contribution' ? <TrendingUp size={20} /> : <AlertCircle size={20} />}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{transaction.reason}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{transaction.date}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <p className={`font-bold ${transaction.type === 'contribution' ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {transaction.type === 'contribution' ? '+' : '-'}{formatCurrency(transaction.amount)}
                          </p>
                          {isAdmin && (
                            <div className="flex items-center gap-1">
                              <button 
                                onClick={() => { setEditingEmergency(transaction); setEmergencyType(transaction.type); setShowEmergencyModal(true); }}
                                className="p-2 text-blue-600 hover:text-blue-700 transition-colors"
                                title="Edit Transaction"
                              >
                                <Edit3 size={18} />
                              </button>
                              <button 
                                onClick={() => deleteItem(transaction.id, 'emergency')}
                                className="p-2 text-rose-600 hover:text-rose-700 transition-colors"
                                title="Delete Transaction"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {filteredEmergency.length === 0 && (
                      <div className="p-12 text-center text-slate-500 dark:text-slate-400">No transactions recorded yet.</div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'ration' && (
              <motion.div 
                key="ration"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Ration System</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Manage inventory and costs for ration distribution.</p>
                  </div>
                  {isAdmin && (
                    <button 
                      onClick={() => setShowRationModal(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none"
                    >
                      <Plus size={18} />
                      <span>Add Item</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredRation.map(item => (
                    <div key={item.id} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-md hover:shadow-xl border border-slate-100 dark:border-slate-800 relative group transition-all duration-300">
                      {isAdmin && (
                        <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                          <button 
                            onClick={() => { setEditingRation(item); setShowRationModal(true); }}
                            className="p-2 text-blue-600 hover:text-blue-700"
                            title="Edit Ration"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button 
                            onClick={() => deleteItem(item.id, 'ration')}
                            className="p-2 text-rose-600 hover:text-rose-700"
                            title="Delete Ration"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                      <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4">
                        <ShoppingBag size={24} />
                      </div>
                      <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{item.name}</h4>
                      <div className="flex items-center justify-between mt-4">
                        <span className="text-sm text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">{item.quantity}</span>
                        <span className="text-xl font-black text-indigo-600">{formatCurrency(item.price)}</span>
                      </div>
                    </div>
                  ))}
                  {rationItems.length === 0 && (
                    <div className="col-span-full p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                      <ShoppingBag size={48} className="mx-auto text-slate-300 mb-4" />
                      <p className="text-slate-500 dark:text-slate-400">No ration items added yet. Start by adding items to your inventory.</p>
                    </div>
                  )}
                </div>

                <div className="bg-indigo-600 p-6 rounded-2xl text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ShoppingBag size={24} />
                    <span className="font-bold">Total Ration Cost</span>
                  </div>
                  <span className="text-2xl font-black">{formatCurrency(totalRationCost)}</span>
                </div>

                {/* Monthly Ration Cost by Member */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <TrendingUp size={20} className="text-indigo-600" />
                      Monthly Ration Cost by Member ({MONTHS[new Date().getMonth()]})
                    </h3>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {monthlyRationByMember.map((m, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                              {idx + 1}
                            </div>
                            <span className="font-bold text-slate-900 dark:text-white">{m.name}</span>
                          </div>
                          <span className="font-black text-indigo-600">{formatCurrency(m.total)}</span>
                        </div>
                      ))}
                      {monthlyRationByMember.length === 0 && (
                        <div className="col-span-full text-center py-4 text-slate-500 dark:text-slate-400">
                          No ration costs recorded for members this month.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">System Settings</h2>
                    <p className="text-slate-500 dark:text-slate-400">Manage your committee configuration and security.</p>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-6 py-3 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-200 dark:shadow-none active:scale-95"
                  >
                    <LogOut size={20} fill="currentColor" />
                    Logout
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white">
                        <Shield size={24} fill="currentColor" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 dark:text-white">Security</h3>
                        <p className="text-xs text-slate-500">Manage access control</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      {isAdmin ? (
                        <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-4">
                          <div>
                            <label className="text-xs font-black text-slate-400 uppercase tracking-wider block mb-2">Change Admin PIN</label>
                            <div className="space-y-2">
                              <input 
                                type="password" 
                                value={oldPinInput}
                                onChange={(e) => setOldPinInput(e.target.value)}
                                placeholder="Current PIN"
                                maxLength={4}
                                className="w-full px-4 py-2 bg-white dark:bg-slate-900 border-none rounded-xl focus:ring-2 focus:ring-blue-500 text-center text-lg tracking-widest dark:text-white"
                              />
                              <input 
                                type="password" 
                                value={newPinInput}
                                onChange={(e) => setNewPinInput(e.target.value)}
                                placeholder="New 4-Digit PIN"
                                maxLength={4}
                                className="w-full px-4 py-2 bg-white dark:bg-slate-900 border-none rounded-xl focus:ring-2 focus:ring-blue-500 text-center text-lg tracking-widest dark:text-white"
                              />
                              <button 
                                onClick={handleUpdatePin}
                                className="w-full py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 dark:shadow-none"
                              >
                                Update PIN
                              </button>
                            </div>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-2 italic text-center">Verify current PIN to set a new one.</p>
                        </div>
                      ) : (
                        <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl text-center">
                          <p className="text-sm text-slate-500">Security settings are only available to administrators.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white">
                        <Camera size={24} fill="currentColor" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 dark:text-white">Branding</h3>
                        <p className="text-xs text-slate-500">Customize app appearance</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-4 p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                      <img 
                        src={shopLogo || 'logo.png'} 
                        alt="Logo" 
                        className="w-24 h-24 rounded-2xl object-cover shadow-xl"
                        onError={(e) => (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/smartpos/200'}
                      />
                      {isAdmin ? (
                        <label className="px-6 py-2 bg-blue-600 text-white text-xs font-black rounded-xl cursor-pointer hover:bg-blue-700 transition-all">
                          Change Logo
                          <input type="file" className="hidden" onChange={handlePhotoUpload} />
                        </label>
                      ) : (
                        <p className="text-xs text-slate-500">Logo can only be changed by administrators.</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-600 rounded-2xl flex items-center justify-center text-white">
                        <MessageSquare size={24} fill="currentColor" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 dark:text-white">Notifications</h3>
                        <p className="text-xs text-slate-500">Manage automated alerts</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">Enable WhatsApp Notifications</p>
                        <p className="text-[10px] text-slate-500">Send receipt links after payment</p>
                      </div>
                      <button 
                        onClick={() => setWhatsappEnabled(!whatsappEnabled)}
                        className={`w-12 h-6 rounded-full transition-all relative ${whatsappEnabled ? 'bg-green-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${whatsappEnabled ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>

                    {whatsappEnabled && (
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">Edit WhatsApp Message Template</label>
                        <textarea 
                          value={whatsappMessageTemplate}
                          onChange={(e) => setWhatsappMessageTemplate(e.target.value)}
                          className="w-full h-32 px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-green-500 text-sm dark:text-white resize-none"
                          placeholder="Enter message template..."
                        />
                        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
                          <p className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase mb-1">Available Variables:</p>
                          <div className="flex flex-wrap gap-2">
                            {['[Member Name]', '[Month]', '[Amount]', '[Date]'].map(v => (
                              <span key={v} className="px-2 py-1 bg-white dark:bg-slate-900 rounded text-[10px] font-mono text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">{v}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {isAdmin && (
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white">
                        <Users size={24} fill="currentColor" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 dark:text-white">User Management</h3>
                        <p className="text-xs text-slate-500">Create and manage system users</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-4">
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Create New User</h4>
                        <div className="space-y-3">
                          <input 
                            type="text"
                            value={newUserName}
                            onChange={(e) => setNewUserName(e.target.value)}
                            placeholder="User Name"
                            className="w-full px-4 py-2 bg-white dark:bg-slate-900 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white"
                          />
                          <input 
                            type="password"
                            value={newUserPin}
                            onChange={(e) => setNewUserPin(e.target.value)}
                            placeholder="4-Digit PIN"
                            maxLength={4}
                            className="w-full px-4 py-2 bg-white dark:bg-slate-900 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white"
                          />
                          <div className="flex bg-white dark:bg-slate-900 p-1 rounded-xl">
                            <button 
                              onClick={() => setNewUserRole('user')}
                              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${newUserRole === 'user' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500'}`}
                            >
                              Regular User
                            </button>
                            <button 
                              onClick={() => setNewUserRole('admin')}
                              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${newUserRole === 'admin' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500'}`}
                            >
                              Admin
                            </button>
                          </div>
                          <button 
                            onClick={handleCreateUser}
                            className="w-full py-3 bg-indigo-600 text-white font-black rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 dark:shadow-none"
                          >
                            Create User
                          </button>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Existing Users</h4>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                          {users.length === 0 ? (
                            <p className="text-xs text-slate-500 italic text-center py-8">No additional users created.</p>
                          ) : (
                            users.map(user => (
                              <div key={user.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black ${user.role === 'admin' ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'}`}>
                                    {user.role === 'admin' ? 'AD' : 'UR'}
                                  </div>
                                  <div>
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">{user.name}</p>
                                    <p className="text-[10px] text-slate-500 uppercase">{user.role}</p>
                                  </div>
                                </div>
                                <button 
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-all"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {isAdmin && (
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-rose-600 rounded-2xl flex items-center justify-center text-white">
                        <Trash2 size={24} fill="currentColor" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 dark:text-white">Danger Zone</h3>
                        <p className="text-xs text-slate-500">Irreversible actions</p>
                      </div>
                    </div>
                    <div className="p-6 border-2 border-rose-100 dark:border-rose-900/30 rounded-3xl bg-rose-50/50 dark:bg-rose-900/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-rose-900 dark:text-rose-400">Reset All Data</p>
                        <p className="text-xs text-rose-600/70 dark:text-rose-500">This will delete all members, payments, and settings.</p>
                      </div>
                      <button 
                        onClick={handleResetData}
                        className="px-6 py-3 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all active:scale-95"
                      >
                        Reset Now
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* --- Modals --- */}
      <AnimatePresence>
        {showHistoryModal && selectedMemberHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg overflow-hidden">
                    {selectedMemberHistory.photo ? (
                      <img src={selectedMemberHistory.photo} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : selectedMemberHistory.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedMemberHistory.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Member History & Transaction Records</p>
                  </div>
                </div>
                <button onClick={closeModal} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-400 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Stats Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-100 dark:border-emerald-800">
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">Total Paid</p>
                    <h4 className="text-2xl font-black text-emerald-700 dark:text-emerald-300">{formatCurrency(memberStats.paid)}</h4>
                  </div>
                  <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800">
                    <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">Ration Cost</p>
                    <h4 className="text-2xl font-black text-indigo-700 dark:text-indigo-300">{formatCurrency(memberStats.rationUsed)}</h4>
                  </div>
                  <div className="p-4 bg-rose-50 dark:bg-rose-900/20 rounded-2xl border border-rose-100 dark:border-rose-800">
                    <p className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-1">Emergency Used</p>
                    <h4 className="text-2xl font-black text-rose-700 dark:text-rose-300">{formatCurrency(memberStats.emergencyUsed)}</h4>
                  </div>
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
                    <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">Net Balance</p>
                    <h4 className="text-2xl font-black text-blue-700 dark:text-blue-300">{formatCurrency(memberStats.paid - memberStats.totalUsed)}</h4>
                  </div>
                </div>

                {/* History Filters */}
                <div className="flex flex-wrap items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <Filter size={16} className="text-slate-400" />
                    <span className="text-sm font-bold text-slate-500">Filters:</span>
                  </div>
                  <select 
                    value={historyFilterType}
                    onChange={(e) => setHistoryFilterType(e.target.value as any)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white"
                  >
                    <option value="all">All Types</option>
                    <option value="payment">Payments</option>
                    <option value="ration">Ration</option>
                    <option value="emergency">Emergency</option>
                  </select>
                  <select 
                    value={historyFilterMonth}
                    onChange={(e) => setHistoryFilterMonth(e.target.value)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm dark:text-white"
                  >
                    <option value="all">All Months</option>
                    {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>

                {/* History Table */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Type</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Description</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {memberHistory.map((item: any) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                          <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">
                            <div className="font-bold text-slate-900 dark:text-white">{item.date}</div>
                            <div className="text-[10px] uppercase">{item.month}</div>
                          </td>
                          <td className="px-4 py-4">
                            <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${
                              item.type === 'payment' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                              item.type === 'ration' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' :
                              'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                            }`}>
                              {item.type}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600 dark:text-slate-400">
                            {item.type === 'payment' ? `Monthly Committee - ${item.month}` :
                             item.type === 'ration' ? `Ration: ${item.name} (${item.quantity})` :
                             `${item.transactionType === 'contribution' ? 'Contribution' : 'Usage'}: ${item.reason}`}
                          </td>
                          <td className={`px-4 py-4 text-sm font-bold text-right ${
                            item.type === 'payment' || (item.type === 'emergency' && item.transactionType === 'contribution') 
                              ? 'text-emerald-600' 
                              : 'text-rose-600'
                          }`}>
                            {item.type === 'payment' || (item.type === 'emergency' && item.transactionType === 'contribution') ? '+' : '-'}
                            {formatCurrency(item.amount)}
                          </td>
                        </tr>
                      ))}
                      {memberHistory.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                            <History size={48} className="mx-auto mb-3 opacity-20" />
                            <p>No transaction history found for this member.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => selectedMemberHistory && downloadHistory(selectedMemberHistory, 'month')}
                    className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-all flex items-center gap-2"
                  >
                    <Download size={14} />
                    This Month
                  </button>
                  <button 
                    onClick={() => selectedMemberHistory && downloadHistory(selectedMemberHistory, 'year')}
                    className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2"
                  >
                    <Download size={14} />
                    Full Year
                  </button>
                </div>
                <button onClick={closeModal} className="px-6 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-xl active:scale-95 transition-all">
                  Close Records
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {(showMemberModal || showPaymentModal || showEmergencyModal || showRationModal) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {showMemberModal ? (editingMember ? 'Edit Member' : 'Add New Member') : 
                   showPaymentModal ? (editingPayment ? 'Edit Payment' : 'Add Monthly Payment') : 
                   showEmergencyModal ? (editingEmergency ? 'Edit Transaction' : (emergencyType === 'contribution' ? 'Add Contribution' : 'Use Emergency Fund')) : 
                   (editingRation ? 'Edit Ration Item' : 'Add Ration Item')}
                </h3>
                <button 
                  onClick={closeModal}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <X size={20} />
                </button>
              </div>

              <form 
                onSubmit={
                  showMemberModal ? handleAddMember : 
                  showPaymentModal ? handleAddPayment : 
                  showEmergencyModal ? handleEmergencyTransaction : 
                  handleAddRation
                }
                className="p-6 space-y-4"
              >
                {showMemberModal && (
                  <>
                    <div className="flex flex-col items-center gap-4 mb-4">
                      <div className="relative group">
                        <div className="w-24 h-24 rounded-full bg-slate-100 dark:bg-slate-800 border-4 border-white dark:border-slate-800 shadow-lg overflow-hidden flex items-center justify-center">
                          {memberPhotoPreview || editingMember?.photo ? (
                            <img src={memberPhotoPreview || editingMember?.photo} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <Users size={40} className="text-slate-300" />
                          )}
                        </div>
                        <label className="absolute bottom-0 right-0 p-2 bg-blue-600 text-white rounded-full shadow-lg cursor-pointer hover:bg-blue-700 transition-colors active:scale-90">
                          <Camera size={16} />
                          <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                        </label>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Click camera icon to upload photo</p>
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
                      <input name="name" defaultValue={editingMember?.name} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Phone Number</label>
                      <input name="phone" defaultValue={editingMember?.phone} required placeholder="03xx-xxxxxxx" className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Address</label>
                      <textarea name="address" defaultValue={editingMember?.address} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white h-24 resize-none" />
                    </div>
                  </>
                )}

                {showPaymentModal && (
                  <>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Select Member</label>
                      <select name="memberId" defaultValue={editingPayment?.memberId} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white">
                        {filteredMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Month</label>
                        <select name="month" defaultValue={editingPayment?.month || MONTHS[new Date().getMonth()]} className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white">
                          {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Day</label>
                        <select name="day" defaultValue={editingPayment?.day} className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white">
                          {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Date</label>
                      <input type="date" name="date" defaultValue={editingPayment?.date || new Date().toISOString().split('T')[0]} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Amount (PKR)</label>
                      <input type="number" name="amount" defaultValue={editingPayment?.amount} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                  </>
                )}

                {showEmergencyModal && (
                  <>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Associate Member (Optional)</label>
                      <select name="memberId" defaultValue={editingEmergency?.memberId} className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white">
                        <option value="">No specific member</option>
                        {filteredMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Amount (PKR)</label>
                      <input type="number" name="amount" defaultValue={editingEmergency?.amount} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Reason / Description</label>
                      <textarea name="reason" defaultValue={editingEmergency?.reason} required placeholder={emergencyType === 'contribution' ? 'e.g., Monthly contribution' : 'e.g., Medical emergency for member X'} className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white h-24 resize-none" />
                    </div>
                  </>
                )}

                {showRationModal && (
                  <>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Assign to Member (Optional)</label>
                      <select name="memberId" defaultValue={editingRation?.memberId} className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white">
                        <option value="">Inventory (Common)</option>
                        {filteredMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Item Name</label>
                      <input name="name" defaultValue={editingRation?.name} required placeholder="e.g., Flour, Sugar, Oil" className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Quantity</label>
                      <input name="quantity" defaultValue={editingRation?.quantity} required placeholder="e.g., 10kg, 5 Liters" className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Price (PKR)</label>
                      <input type="number" name="price" defaultValue={editingRation?.price} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 dark:text-white" />
                    </div>
                  </>
                )}

                <button 
                  type="submit" 
                  disabled={!isAdmin}
                  className={`w-full py-3 bg-blue-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-200 dark:shadow-none mt-4 active:scale-95 ${!isAdmin ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-700'}`}
                >
                  {editingMember || editingEmergency || editingRation || editingPayment ? 'Update & Save' : 'Confirm & Save'}
                </button>

                {showMemberModal && editingMember && (
                  <button 
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => {
                      deleteItem(editingMember.id, 'member');
                      closeModal();
                    }}
                    className={`w-full py-3 mt-3 border-2 border-rose-600 text-rose-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2 active:scale-95 ${!isAdmin ? 'opacity-50 cursor-not-allowed' : 'hover:bg-rose-600 hover:text-white'}`}
                  >
                    <Trash2 size={18} />
                    Delete Member Permanently
                  </button>
                )}

                {showPaymentModal && editingPayment && (
                  <button 
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => {
                      deleteItem(editingPayment.id, 'payment');
                      closeModal();
                    }}
                    className={`w-full py-3 mt-3 border-2 border-rose-600 text-rose-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2 active:scale-95 ${!isAdmin ? 'opacity-50 cursor-not-allowed' : 'hover:bg-rose-600 hover:text-white'}`}
                  >
                    <Trash2 size={18} />
                    Delete Payment Record
                  </button>
                )}

                {showEmergencyModal && editingEmergency && (
                  <button 
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => {
                      deleteItem(editingEmergency.id, 'emergency');
                      closeModal();
                    }}
                    className={`w-full py-3 mt-3 border-2 border-rose-600 text-rose-600 font-bold rounded-xl transition-all flex items-center justify-center gap-2 active:scale-95 ${!isAdmin ? 'opacity-50 cursor-not-allowed' : 'hover:bg-rose-600 hover:text-white'}`}
                  >
                    <Trash2 size={18} />
                    Delete Transaction
                  </button>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- Floating AI Assistant --- */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4 print:hidden">
        <AnimatePresence>
          {showAIChat && (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="w-80 sm:w-96 h-[500px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
            >
              <div className="p-4 bg-blue-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare size={20} />
                  <span className="font-bold">SmartCommittee AI</span>
                </div>
                <button onClick={() => setShowAIChat(false)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 p-4 overflow-y-auto space-y-4">
                <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-2xl rounded-tl-none text-sm text-slate-700 dark:text-slate-300">
                  Hello! I can help you analyze your committee data. Ask me about total collections, member status, or ration costs.
                </div>
                <div className="bg-blue-600 p-3 rounded-2xl rounded-tr-none text-sm text-white ml-auto w-fit">
                  What is the total emergency fund balance?
                </div>
                <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-2xl rounded-tl-none text-sm text-slate-700 dark:text-slate-300">
                  The current emergency fund balance is {formatCurrency(emergencyBalance)}. You have {emergencyTransactions.length} total transactions in this fund.
                </div>
              </div>
              <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex gap-2">
                  <input type="text" placeholder="Ask AI..." className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 dark:text-white" />
                  <button className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors">
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        <button 
          onClick={() => setShowAIChat(!showAIChat)}
          className="w-14 h-14 bg-blue-600 text-white rounded-full shadow-xl shadow-blue-200 dark:shadow-none flex items-center justify-center hover:scale-110 transition-transform active:scale-95"
        >
          <MessageSquare size={28} />
        </button>
      </div>

      {/* --- Mobile Navigation --- */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-2 py-1 flex justify-around items-center z-40 print:hidden safe-area-bottom">
        <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={LayoutDashboard} label="Home" />
        <NavButton active={activeTab === 'members'} onClick={() => setActiveTab('members')} icon={Users} label="Members" />
        <NavButton active={activeTab === 'committee'} onClick={() => setActiveTab('committee')} icon={Wallet} label="Payments" />
        <NavButton active={activeTab === 'emergency'} onClick={() => setActiveTab('emergency')} icon={AlertCircle} label="Emergency" />
        <NavButton active={activeTab === 'ration'} onClick={() => setActiveTab('ration')} icon={ShoppingBag} label="Ration" />
        <NavButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={Settings} label="Settings" />
      </nav>

      {/* --- Global Styles --- */}
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        
        .safe-area-bottom {
          padding-bottom: calc(0.5rem + env(safe-area-inset-bottom));
        }

        @media print {
          .print\\:hidden { display: none !important; }
          body { background: white !important; color: black !important; }
          .bg-slate-950 { background: white !important; }
          .dark { color: black !important; }
          main { padding: 0 !important; }
          .rounded-2xl, .rounded-3xl { border-radius: 0 !important; border: 1px solid #eee !important; }
          .shadow-sm, .shadow-lg, .shadow-xl, .shadow-2xl { box-shadow: none !important; }
          table { width: 100% !important; border-collapse: collapse !important; }
          th, td { border: 1px solid #eee !important; padding: 8px !important; }
        }
      `}</style>
    </div>
  );
}
