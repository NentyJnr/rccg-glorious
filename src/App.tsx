import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Church,
  Users,
  Calendar,
  DollarSign,
  UserPlus,
  Shield,
  ShieldCheck,
  HeartHandshake,
  MapPin,
  Settings,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Building2,
  Sparkles,
  FileText,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  Activity,
  X,
  Clock,
  Sliders,
  Plus,
  Upload,
  Trash2,
  Pencil,
  Link,
  Globe,
  UserCheck,
  Download,
  FileSpreadsheet,
  Eye,
  EyeOff,
  Paperclip,
  Check,
  Search,
  Award,
  GraduationCap,
  Share2,
  Copy,
  ExternalLink,
  Camera,
  User,
  Receipt,
  Send,
  Printer,
  Gift
} from 'lucide-react';
import { LoginPage } from './components/LoginPage';
import { ChurchWebsite } from './components/ChurchWebsite';
import { YouthMinistryWebsite } from './components/YouthMinistryWebsite';
import { PortalComingSoonPage } from './components/PortalComingSoonPage';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { UserAccessGovernance } from './components/UserAccessGovernance';
import { EventGalleryManagerModal } from './components/EventGalleryManagerModal';
import { api, API_BASE_URL, clearAuthSession } from './services/apiClient';
import { processSsoCallback } from './services/ssoService';

export interface EventSpeakerItem {
  id?: string;
  fullName: string;
  ecclesiasticalTitle: string;
  ministryRole: string;
  photoUrl?: string;
  organization?: string;
  shortBio?: string;
  displayOrder?: number;
}

export interface EventDailyScheduleItem {
  id?: string;
  dayNumber: number;
  date: string;
  timeString: string;
  sessionTitle?: string;
}

export interface ParishEventItem {
  id: string;
  title: string;
  theme?: string;
  description: string;
  coverImageUrl: string;
  eventDate: string;
  endDate?: string;
  timeString: string;
  venue: string;
  category: string;
  isFeatured: boolean;
  registrationRequired: boolean;
  status: 'Upcoming' | 'Completed' | 'Cancelled' | 'Draft';
  maxCapacity?: number;
  isMultiDay?: boolean;
  dailySchedules?: EventDailyScheduleItem[];
  speakers?: EventSpeakerItem[];
  photoCount?: number;
}

export const formatMultiDaySummary = (schedules: EventDailyScheduleItem[]): string => {
  if (!schedules || schedules.length === 0) return '';
  if (schedules.length === 1) {
    return schedules[0].timeString || '';
  }
  const parts = schedules.map(s => {
    let dayLabel = `Day ${s.dayNumber}`;
    if (s.date) {
      try {
        const partsDate = s.date.split('-');
        if (partsDate.length === 3) {
          const d = new Date(Number(partsDate[0]), Number(partsDate[1]) - 1, Number(partsDate[2]));
          dayLabel = `Day ${s.dayNumber} (${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
        }
      } catch { }
    }
    const titlePart = s.sessionTitle && s.sessionTitle.trim() ? ` [${s.sessionTitle.trim()}]` : '';
    return `${dayLabel}: ${s.timeString || 'TBD'}${titlePart}`;
  });
  return `${schedules.length} Days • ${parts.join(' | ')}`;
};

export const parseScheduleFromString = (timeString: string, eventDate: string): EventDailyScheduleItem[] => {
  if (!timeString || (!timeString.includes('Day ') && !timeString.includes('|'))) {
    return [
      {
        dayNumber: 1,
        date: eventDate ? eventDate.split('T')[0] : new Date().toISOString().split('T')[0],
        timeString: timeString || '6:00 PM GMT',
        sessionTitle: 'Main Service'
      }
    ];
  }

  const cleanStr = timeString.replace(/^\d+\s+Days\s*•\s*/i, '');
  const segments = cleanStr.split('|').map(s => s.trim()).filter(Boolean);

  if (segments.length === 0) {
    return [
      {
        dayNumber: 1,
        date: eventDate ? eventDate.split('T')[0] : new Date().toISOString().split('T')[0],
        timeString: timeString,
        sessionTitle: 'Main Service'
      }
    ];
  }

  const baseDate = eventDate ? new Date(eventDate) : new Date();

  return segments.map((seg, idx) => {
    let time = seg;
    let title = '';
    const titleMatch = seg.match(/\[(.*?)\]/);
    if (titleMatch) {
      title = titleMatch[1];
      seg = seg.replace(/\[.*?\]/, '').trim();
    }

    const colonIdx = seg.indexOf(':');
    if (colonIdx > -1) {
      time = seg.substring(colonIdx + 1).trim();
    }

    const d = new Date(baseDate);
    d.setDate(d.getDate() + idx);
    const dateStr = !isNaN(d.getTime()) ? d.toISOString().split('T')[0] : '';

    return {
      dayNumber: idx + 1,
      date: dateStr,
      timeString: time,
      sessionTitle: title
    };
  });
};

const INITIAL_ADMIN_EVENTS: ParishEventItem[] = [
  {
    id: 'evt-1',
    title: 'Annual Praise & Worship Night 2026',
    theme: 'Sounds of Victory & Divine Exaltation',
    description: "Join us for an unforgettable night of high praise, deep worship, and prophetic ministrations as we celebrate God's divine faithfulness across the zone.",
    coverImageUrl: '/event_praise_night.jpg',
    eventDate: '2026-10-24',
    timeString: 'Friday, October 24, 2026 • 9:00 PM GMT',
    venue: 'Main Sanctuary Auditorium, RCCG Glorious Church Parish',
    category: 'Praise & Worship',
    isFeatured: true,
    registrationRequired: true,
    status: 'Upcoming',
    maxCapacity: 500,
    speakers: [
      {
        fullName: 'Pastor E. A. Adeboye',
        ecclesiasticalTitle: 'Pastor',
        ministryRole: 'General Overseer / Apostolic Blessings',
        organization: 'RCCG Worldwide',
        photoUrl: '/adeboye-enoch-jpeg.webp',
        shortBio: 'General Overseer of the Redeemed Christian Church of God.'
      },
      {
        fullName: 'Pastor (Dr.) Taiwo Adetunji',
        ecclesiasticalTitle: 'Pastor (Dr.)',
        ministryRole: 'Host Pastor & Convener',
        organization: 'RCCG Glorious Church',
        photoUrl: '/dr_taiwo_adetunji.jpg',
        shortBio: 'Pastor-in-Charge of RCCG Glorious Church Parish.'
      },
      {
        fullName: 'Minister David Okafor',
        ecclesiasticalTitle: 'Minister',
        ministryRole: 'Guest Worship Minister',
        organization: 'RCCG National Praise Team',
        photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300',
        shortBio: 'Anointed worship leader and recording psalmist.'
      }
    ]
  },
  {
    id: 'evt-2',
    title: 'Kingdom Youth Leadership Summit',
    theme: 'Empowered for Dominion & Excellence',
    description: 'Empowering young professionals, students, and emerging kingdom leaders with biblical wisdom, career strategies, and spiritual capacity to excel.',
    coverImageUrl: '/event_youth_summit.jpg',
    eventDate: '2026-11-13',
    endDate: '2026-11-15',
    timeString: '3 Days • Day 1 (Nov 13): 6:00 PM | Day 2 (Nov 14): 10:00 AM & 4:00 PM | Day 3 (Nov 15): 9:00 AM',
    venue: 'Youth Center & Online Virtual Live Stream',
    category: 'Youth & Leadership',
    isFeatured: true,
    registrationRequired: true,
    status: 'Upcoming',
    maxCapacity: undefined,
    isMultiDay: true,
    dailySchedules: [
      {
        dayNumber: 1,
        date: '2026-11-13',
        timeString: 'Friday, 6:00 PM GMT',
        sessionTitle: 'Opening Rally & Career Insights'
      },
      {
        dayNumber: 2,
        date: '2026-11-14',
        timeString: 'Saturday, 10:00 AM & 4:00 PM GMT',
        sessionTitle: 'Workshops, Mentorship & Breakout Labs'
      },
      {
        dayNumber: 3,
        date: '2026-11-15',
        timeString: 'Sunday, 9:00 AM GMT',
        sessionTitle: 'Grand Commissioning & Anointing Service'
      }
    ],
    speakers: [
      {
        fullName: 'Pastor (Dr.) Taiwo Adetunji',
        ecclesiasticalTitle: 'Pastor (Dr.)',
        ministryRole: 'Host & Keynote Speaker',
        organization: 'RCCG Glorious Church',
        photoUrl: '/dr_taiwo_adetunji.jpg',
        shortBio: 'Spiritual mentor and leadership coach equipping the next generation.'
      },
      {
        fullName: 'Sister Grace Usang',
        ecclesiasticalTitle: 'Sister',
        ministryRole: 'Guest Speaker / Career Panelist',
        organization: 'Vatebra Enterprise Tech',
        photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300',
        shortBio: 'Enterprise technology leader and youth career mentor.'
      }
    ]
  }
];

interface OrganizationSetting {
  parishName: string;
  logoUrl: string;
  baseCurrency: string;
}

interface Minister {
  id: string;
  title: string;
  fullName: string;
}

interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  assignedDepartment?: string;
  mustChangePassword: boolean;
  isActive: boolean;
}

export interface Member {
  id: string;
  surname: string;
  firstname: string;
  fullName: string;
  whatsappNumber: string;
  email: string;
  homeAddress: string;
  dobDay: number;
  dobMonth: string;
  gender: string;
  maritalStatus?: 'Single' | 'Married' | 'Engaged' | 'Widowed' | 'Divorced';
  profileImageUrl?: string | null;
  membershipStatus: 'Full Member' | 'New Convert' | 'First Timer' | 'Under Follow-up';
  assignedDepartment?: string | null;
  isHod?: boolean;
  role: 'Member' | 'Workforce' | 'Minister';
  ecclesiasticalTitle?: string | null;
  dateJoined: string;
}

export interface WorkerRegistration {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  gender: string;
  preferredDepartment: string;
  submissionDate: string;
  assignedMinisterId: string | null;
  assignedMinisterName: string | null;
  currentStage: 'Baptismal Class' | 'Believers Class' | 'Worker in Training' | 'Approved Worker';
  stageStatus: 'Pending' | 'Enrolled' | 'Completed';
  certificates: {
    baptismCertName?: string | null;
    believersCertName?: string | null;
    witCertName?: string | null;
  };
  notes?: string;
}

export interface DenominationBreakdown {
  n1000?: number;
  n500?: number;
  n200?: number;
  n100?: number;
  n50?: number;
}

interface OfferingItem {
  categoryId: string;
  name: string;
  amount: number;
  denominations?: DenominationBreakdown;
  isBreakdownOpen?: boolean;
}

export interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
}

interface ServiceReport {
  id: string;
  serviceTypeName: string;
  category: 'Midweek' | 'Sunday';
  serviceDate: string;
  menCount: number;
  womenCount: number;
  childrenCount: number;
  totalAttendance: number;
  firstTimersCount: number;
  newConvertsCount: number;
  preacherName?: string;
  totalOffering: number;
  totalExpenses?: number;
  netOffering?: number;
  offeringsBreakdown?: OfferingItem[];
  expensesBreakdown?: ExpenseItem[];
}

export interface HouseFellowshipReportItem {
  id: string;
  centerName: string;
  reportDate: string;
  menCount: number;
  womenCount: number;
  childrenCount: number;
  totalAttendance: number;
  offeringAmount: number;
  studyTopic: string;
  leaderName?: string;
}

export interface OutreachReportItem {
  id: string;
  locationName: string;
  reportDate: string;
  menReached: number;
  womenReached: number;
  childrenReached: number;
  totalReached: number;
  soulsWonCount: number;
  leaderName?: string;
}

interface ServiceCategoryItem {
  id: string;
  name: string;
  description?: string;
  colorTheme?: string;
}

interface ServiceTypeItem {
  id: string;
  name: string;
  category: string;
  code?: string;
  defaultDay?: string;
  defaultTime?: string;
  leadMinisterId?: string;
  trackAttendance: boolean;
  trackOfferings: boolean;
  description?: string;
  isActive: boolean;
}

interface OfferingCategoryItem {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

export interface LeadershipCouncilMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: string;
}

interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  headOfDepartment?: string;
  description?: string;
  meetingSchedule?: string;
  isActive: boolean;
  leadershipCouncil?: LeadershipCouncilMember[];
  leadershipCouncilJson?: string;
}

const getHodDepartment = (user: User | null): string => {
  if (!user) return 'Ushering & Protocol';
  if (user.assignedDepartment) return user.assignedDepartment;
  const text = ((user.fullName || '') + ' ' + (user.email || '')).toLowerCase();
  if (text.includes('ushering') || text.includes('grace usang') || text.includes('hod.ushering')) return 'Ushering & Protocol';
  if (text.includes('choir') || text.includes('david okafor') || text.includes('hod.choir')) return 'Choir & Praise Team';
  if (text.includes('fellowship') || text.includes('samuel adebayo') || text.includes('hod.fellowship')) return 'Follow-up & Welfare';
  if (text.includes('outreach') || text.includes('peter king') || text.includes('hod.outreach')) return 'Evangelism & Outreach';
  return 'Ushering & Protocol';
};

export default function App() {
  const [viewMode, setViewMode] = useState<'website' | 'portal' | 'youth'>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#youth') return 'youth';
      if (window.location.hash === '#portal') return 'portal';
      const saved = localStorage.getItem('cms_view_mode');
      if (saved === 'portal' || saved === 'youth' || saved === 'website') return saved;
    }
    return 'website';
  });

  useEffect(() => {
    localStorage.setItem('cms_view_mode', viewMode);
  }, [viewMode]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#youth') {
        setViewMode('youth');
      } else if (window.location.hash === '#portal') {
        setViewMode('portal');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const [showDraftLogin, setShowDraftLogin] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'service-report' | 'events' | 'membership' | 'departments' | 'users' | 'fellowship' | 'setup' | 'duty-management' | 'reports'>('dashboard');

  // Organization Branding State
  const [org, setOrg] = useState<OrganizationSetting>({
    parishName: 'RCCG Glorious Church',
    logoUrl: '/glorious_church_logo.png',
    baseCurrency: 'NGN'
  });

  // --- SUB-TAB & SECTION NAVIGATION STATES ---
  const [membershipSubTab, setMembershipSubTab] = useState<'directory' | 'registration' | 'birthdays' | 'workforce-upload'>('directory');
  const [selectedBirthdayMonth, setSelectedBirthdayMonth] = useState<string>(new Date().toLocaleString('default', { month: 'long' }));
  const [userSubTab, setUserSubTab] = useState<'portal-users' | 'ministers' | 'member-upload' | 'role-assignment' | 'workers-registration' | 'assignment'>('portal-users');
  const [setupSubTab, setSetupSubTab] = useState<'service-types' | 'offering-categories' | 'branding'>('service-types');
  const [departmentSubTab, setDepartmentSubTab] = useState<'departments-list' | 'assign-hod' | 'department-report'>('departments-list');
  const [selectedReportDept, setSelectedReportDept] = useState<string>('All');
  const [assignHodDept, setAssignHodDept] = useState<string>('Ushering Department');
  const [assignHodPerson, setAssignHodPerson] = useState<string>('');

  // Duty Roster State & Interfaces
  const [rosters, setRosters] = useState<any[]>([]);

  const [rosterSelectedDept, setRosterSelectedDept] = useState<string>('Choir & Praise Team');
  const [rosterSelectedMonth, setRosterSelectedMonth] = useState<string>('2026-10');
  const [showAddNightVigilModal, setShowAddNightVigilModal] = useState<boolean>(false);
  const [nightVigilDate, setNightVigilDate] = useState<string>('2026-10-16');
  const [nightVigilTitle, setNightVigilTitle] = useState<string>('Monthly Night Vigil');
  const [nightVigilTime, setNightVigilTime] = useState<string>('10:00 PM');
  const [showRosterExportModal, setShowRosterExportModal] = useState<boolean>(false);
  const [rosterSuccessAlert, setRosterSuccessAlert] = useState<string | null>(null);

  // Choir Ministration & Service Editing / Deleting State
  const [deletedServices, setDeletedServices] = useState<string[]>([]);
  const [renamedServices, setRenamedServices] = useState<{ [serviceId: string]: string }>({});
  const [deletedRolesPerService, setDeletedRolesPerService] = useState<{ [serviceId: string]: string[] }>({});
  const [renamedRolesPerService, setRenamedRolesPerService] = useState<{ [serviceId: string]: { [roleKey: string]: string } }>({});
  const [customRolesPerService, setCustomRolesPerService] = useState<{ [serviceId: string]: Array<{ key: string; label: string; icon: string; color: string }> }>({});

  const [editingRoleState, setEditingRoleState] = useState<{ serviceId: string; roleKey: string; currentLabel: string } | null>(null);
  const [newRoleLabelInput, setNewRoleLabelInput] = useState<string>('');

  const [addingRoleServiceId, setAddingRoleServiceId] = useState<string | null>(null);
  const [newRoleTitleInput, setNewRoleTitleInput] = useState<string>('');

  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [newServiceTitleInput, setNewServiceTitleInput] = useState<string>('');

  // Admin Master Roster & Official PDF Print State
  const [monthlyRosterTheme, setMonthlyRosterTheme] = useState<string>('WORK IN THE SPIRIT (GALATIANS 5 VS 16)');
  const [showPrintPdfModal, setShowPrintPdfModal] = useState<boolean>(false);
  const [adminRosterScheduleData, setAdminRosterScheduleData] = useState<{
    [serviceId: string]: {
      coordinator: string;
      usherInCharge: string;
      praiseLeader: string;
      officiatingMinister: string;
      openHeavensLeader: string;
    }
  }>({
    srv1: { coordinator: 'BRO. PHILLIP', usherInCharge: 'SIS. BLESSING', praiseLeader: 'BRO. JOHNSON GANGAN', officiatingMinister: 'PST. ADETUNJI', openHeavensLeader: '' },
    srv2: { coordinator: 'BRO. PHILLIP', usherInCharge: 'DEACONESS BISOYE', praiseLeader: 'BRO. OLALEKAN', officiatingMinister: 'DEACON IDOWU', openHeavensLeader: '' },
    srv3: { coordinator: 'BRO. PHILLIP', usherInCharge: 'USHERS', praiseLeader: 'CHOIR', officiatingMinister: 'DADDY G.O.', openHeavensLeader: '' },
    srv4: { coordinator: 'BRO. DANIEL', usherInCharge: 'BRO. NENTY', praiseLeader: 'SIS. PRECIOUS', officiatingMinister: 'BRO. SAMUEL EGBA', openHeavensLeader: '' },
    srv5: { coordinator: 'BRO. PHILLIP', usherInCharge: 'DEACONESS BISOYE', praiseLeader: 'SIS. STEPHANIE', officiatingMinister: 'BRO. MICHAEL SHONIBARE', openHeavensLeader: '' },
    srv6: { coordinator: 'BRO. PHILLIP', usherInCharge: 'BRO. NENTY', praiseLeader: 'SIS. MARY', officiatingMinister: 'MUMMY CHUKWUMA', openHeavensLeader: 'SIS. PRAISE' },
    srv7: { coordinator: 'BRO. PHILLIP', usherInCharge: 'SIS. BLESSING', praiseLeader: 'BRO. OLA', officiatingMinister: 'BRO. RAPHAEL', openHeavensLeader: '' },
    srv8: { coordinator: 'BRO. PHILLIP', usherInCharge: 'USHERS', praiseLeader: 'CHOIR', officiatingMinister: 'SIS. MERCY ZAINAB', openHeavensLeader: '' },
    srv9: { coordinator: 'VIGIL', usherInCharge: 'VIGIL', praiseLeader: 'VIGIL', officiatingMinister: 'VIGIL', openHeavensLeader: 'VIGIL' },
    srv10: { coordinator: 'BRO. PHILLIP', usherInCharge: 'SIS. BISOYE', praiseLeader: 'BRO. SAMUEL', officiatingMinister: 'BRO. FELIX', openHeavensLeader: 'BRO. JOHNSON (GANGAN)' },
    srv11: { coordinator: 'BRO. PHILLIP', usherInCharge: 'BRO. NENTY', praiseLeader: 'BRO. GODWIN', officiatingMinister: 'DEACON TAIWO IDOWU', openHeavensLeader: '' },
    srv12: { coordinator: 'BRO. PHILLIP', usherInCharge: 'BRO. NENTY', praiseLeader: 'BRO. GODWIN', officiatingMinister: 'PRAISE SUNDAY', openHeavensLeader: 'SIS. BLESSING' }
  });

  // Members Directory & Registration State
  const [members, setMembers] = useState<Member[]>([]);

  // Single Member Form State
  const [regSurname, setRegSurname] = useState('');
  const [regFirstname, setRegFirstname] = useState('');
  const [regOtherName, setRegOtherName] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regDobDay, setRegDobDay] = useState<number>(1);
  const [regDobMonth, setRegDobMonth] = useState<string>('January');
  const [regGender, setRegGender] = useState('Male');
  const [regMaritalStatus, setRegMaritalStatus] = useState<'Single' | 'Married' | 'Engaged' | 'Widowed' | 'Divorced'>('Single');
  const [regDepartment, setRegDepartment] = useState<string>('');
  const [regProfileImageUrl, setRegProfileImageUrl] = useState<string | null>(null);
  const [regStatus, setRegStatus] = useState<Member['membershipStatus']>('Full Member');

  // Shareable Link & Public Form State
  const [showPublicMemberForm, setShowPublicMemberForm] = useState(false);
  const [publicFormSuccess, setPublicFormSuccess] = useState(false);

  // Shareable Public House Fellowship State
  const [showPublicFellowshipForm, setShowPublicFellowshipForm] = useState(false);
  const [publicFellowshipSuccess, setPublicFellowshipSuccess] = useState(false);
  const [pubFellowshipCenter, setPubFellowshipCenter] = useState('Grace Center - Victoria Island');
  const [pubFellowshipLeader, setPubFellowshipLeader] = useState('Brother Samuel');
  const [pubFellowshipTopic, setPubFellowshipTopic] = useState('Living a Life of Holiness');
  const [pubFellowshipMen, setPubFellowshipMen] = useState<number>(8);
  const [pubFellowshipWomen, setPubFellowshipWomen] = useState<number>(12);
  const [pubFellowshipChildren, setPubFellowshipChildren] = useState<number>(5);
  const [pubFellowshipOffering, setPubFellowshipOffering] = useState<number>(25000);

  // Shareable Public Outreach & Evangelism Log State
  const [showPublicOutreachForm, setShowPublicOutreachForm] = useState(false);
  const [publicOutreachSuccess, setPublicOutreachSuccess] = useState(false);
  const [pubOutreachLocation, setPubOutreachLocation] = useState('Market Square Outreach');
  const [pubOutreachLeader, setPubOutreachLeader] = useState('Minister David Okafor');
  const [pubOutreachMen, setPubOutreachMen] = useState<number>(25);
  const [pubOutreachWomen, setPubOutreachWomen] = useState<number>(30);
  const [pubOutreachChildren, setPubOutreachChildren] = useState<number>(15);
  const [pubOutreachSouls, setPubOutreachSouls] = useState<number>(14);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('register') === 'member') {
      setShowPublicMemberForm(true);
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
    if (urlParams.get('report') === 'fellowship') {
      setShowPublicFellowshipForm(true);
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
    if (urlParams.get('report') === 'outreach') {
      setShowPublicOutreachForm(true);
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  }, []);

  const handleClosePublicMemberForm = () => {
    setShowPublicMemberForm(false);
    setPublicFormSuccess(false);
    if (window.history && window.history.replaceState && window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleClosePublicFellowshipForm = () => {
    setShowPublicFellowshipForm(false);
    setPublicFellowshipSuccess(false);
    if (window.history && window.history.replaceState && window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleClosePublicOutreachForm = () => {
    setShowPublicOutreachForm(false);
    setPublicOutreachSuccess(false);
    if (window.history && window.history.replaceState && window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const [bulkFileName, setBulkFileName] = useState<string | null>(null);
  const [parsedPreviewMembers, setParsedPreviewMembers] = useState<Member[]>([]);
  const [uploadSuccessBanner, setUploadSuccessBanner] = useState<string | null>(null);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState('All');

  const handleDeleteMember = async (id: string) => {
    try {
      const res = await api.delete(`/Members/${id}`);
      if (res.success) {
        setMembers(prev => prev.filter(m => m.id !== id));
        setUsers(prev => prev.filter(u => u.id !== id));
        showNotification('Member deleted from database.', 'success');
      } else {
        showNotification(res.message || 'Failed to delete member.', 'error');
      }
    } catch {
      showNotification('Failed to delete member.', 'error');
    }
  };

  const [resendModalMember, setResendModalMember] = useState<Member | null>(null);
  const [resendModalEmail, setResendModalEmail] = useState('');
  const [isResendingWelcome, setIsResendingWelcome] = useState(false);

  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);

  const handleMandatoryPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePasswordError(null);
    if (newPasswordInput.length < 8) {
      setChangePasswordError('Password must be at least 8 characters long.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setChangePasswordError('Passwords do not match.');
      return;
    }
    setIsChangingPassword(true);
    try {
      const res = await api.post('/Auth/change-password', {
        userId: currentUser?.id,
        currentPassword: currentPasswordInput,
        newPassword: newPasswordInput
      });
      if (res.success && currentUser) {
        const updatedUser = { ...currentUser, mustChangePassword: false };
        setCurrentUser(updatedUser);
        try {
          localStorage.setItem('rccg_cms_user', JSON.stringify(updatedUser));
        } catch { }
        setCurrentPasswordInput('');
        setNewPasswordInput('');
        setConfirmPasswordInput('');
        showNotification('Password updated successfully! Welcome to the portal.', 'success');
      } else {
        setChangePasswordError(res.message || 'Failed to update password.');
      }
    } catch {
      setChangePasswordError('Failed to update password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleOpenResendModal = (member: Member) => {
    setResendModalMember(member);
    setResendModalEmail(member.email === 'N/A' ? '' : member.email);
  };

  const handleConfirmResendWelcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendModalMember) return;
    const trimmedEmail = resendModalEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      showNotification('Please enter a valid email address.', 'error');
      return;
    }
    setIsResendingWelcome(true);
    try {
      const res = await api.post<{ email: string }>(`/Members/${resendModalMember.id}/resend-welcome`, { email: trimmedEmail });
      if (res.success) {
        const finalEmail = res.data?.email || trimmedEmail;
        setMembers(prev => prev.map(m => m.id === resendModalMember.id ? { ...m, email: finalEmail } : m));
        setUsers(prev => prev.map(u => u.id === resendModalMember.id ? { ...u, email: finalEmail, mustChangePassword: true } : u));
        showNotification(`Welcome email & one-time password sent to ${finalEmail}.`, 'success');
        setResendModalMember(null);
      } else {
        showNotification(res.message || 'Failed to resend welcome email.', 'error');
      }
    } catch {
      showNotification('Failed to resend welcome email.', 'error');
    } finally {
      setIsResendingWelcome(false);
    }
  };

  // Members Inner Tab & Department Leadership State
  const [membersInnerTab, setMembersInnerTab] = useState<'members-list' | 'dept-leadership'>('members-list');
  const [deptAssignModalMember, setDeptAssignModalMember] = useState<Member | null>(null);
  const [selectedDept, setSelectedDept] = useState<string>('Ushering & Protocol');
  const [isHodToggle, setIsHodToggle] = useState<boolean>(false);

  // Service Report Sub-Tabs & Filtering State
  const [serviceReportSubTab, setServiceReportSubTab] = useState<'entry' | 'filter-reports'>('entry');
  const [filterStartDate, setFilterStartDate] = useState<string>('2026-09-01');
  const [filterEndDate, setFilterEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [filterServiceTypeName, setFilterServiceTypeName] = useState<string>('All');
  const [filterReportType, setFilterReportType] = useState<'All' | 'Demographics' | 'Financial'>('All');

  // Role Elevation & Department Assignment Modal State
  const [roleAssignModalMember, setRoleAssignModalMember] = useState<Member | null>(null);
  const [selectedDeptForMember, setSelectedDeptForMember] = useState<string>('Ushering & Protocol');
  const [targetRoleForMember, setTargetRoleForMember] = useState<'Member' | 'Workforce' | 'Minister'>('Workforce');
  const [selectedTitleForMinister, setSelectedTitleForMinister] = useState<string>('Pastor');

  const handleSaveDepartmentAndLeadership = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptAssignModalMember) return;

    setMembers(prev => prev.map(m => {
      if (m.id === deptAssignModalMember.id) {
        return {
          ...m,
          assignedDepartment: selectedDept,
          isHod: isHodToggle,
          role: m.role === 'Member' ? 'Workforce' : m.role
        };
      }
      return m;
    }));

    setUploadSuccessBanner(
      `Successfully assigned ${deptAssignModalMember.fullName} to ${selectedDept}${isHodToggle ? ' as Head of Department (HOD)' : ''}!`
    );
    setDeptAssignModalMember(null);
    setTimeout(() => setUploadSuccessBanner(null), 6000);
  };

  const handleRegisterSingleMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regSurname || !regFirstname || !regWhatsapp) {
      showNotification('Please fill in Surname, Firstname, and Whatsapp Number.', 'error');
      return;
    }

    const newMember: Member = {
      id: 'mem_' + Date.now(),
      surname: regSurname,
      firstname: regFirstname,
      fullName: `${regSurname} ${regFirstname}`,
      whatsappNumber: regWhatsapp,
      email: regEmail || 'N/A',
      homeAddress: regAddress || 'N/A',
      dobDay: regDobDay,
      dobMonth: regDobMonth,
      gender: regGender,
      maritalStatus: regMaritalStatus,
      profileImageUrl: regProfileImageUrl,
      membershipStatus: regStatus,
      assignedDepartment: null,
      role: 'Member',
      dateJoined: new Date().toISOString().split('T')[0]
    };

    setMembers(prev => [newMember, ...prev]);
    setUploadSuccessBanner(`Successfully registered ${newMember.fullName} into parish records!`);

    // Sync to central database
    api.post('/Members', {
      fullName: newMember.fullName,
      email: newMember.email,
      phone: newMember.whatsappNumber,
      role: newMember.role,
      department: newMember.assignedDepartment
    }).then(res => {
      if (res.success) {
        showNotification(`${newMember.fullName} synchronized to central membership database!`, 'success');
      }
    }).catch(e => console.warn('Member live sync error:', e));
    setRegSurname('');
    setRegFirstname('');
    setRegWhatsapp('');
    setRegEmail('');
    setRegAddress('');
    setRegDobDay(1);
    setRegDobMonth('January');
    setRegGender('Male');
    setRegMaritalStatus('Single');
    setRegProfileImageUrl(null);
    setTimeout(() => setUploadSuccessBanner(null), 6000);
  };

  // Bulk Upload CSV Handlers
  const handleDownloadCSVTemplate = () => {
    const csvContent = "Surname,Firstname,Whatsapp Number,EmailAddress,Home Address,DOB Day,DOB Month,Gender\n" +
      "King,Samuel,+2348011223344,samuel@example.com,10 Mission Road Lagos,15,May,Male\n" +
      "Chidinma,Joy,+2348055667788,joy@example.com,25 Victoria Island Lagos,20,October,Female\n";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'RCCG_Parish_Members_Registration_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileSelectForMemberUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkFileName(file.name);
    const mockParsed: Member[] = [
      { id: 'up1_' + Date.now(), surname: 'Vance', firstname: 'Felix', fullName: 'Vance Felix', whatsappNumber: '+2348039990011', email: 'felix.v@gmail.com', homeAddress: '14 Toyin Street Ikeja', dobDay: 12, dobMonth: 'June', gender: 'Male', membershipStatus: 'Full Member', role: 'Member', dateJoined: new Date().toISOString().split('T')[0] },
      { id: 'up2_' + Date.now(), surname: 'Benson', firstname: 'Abigail', fullName: 'Benson Abigail', whatsappNumber: '+2348028881122', email: 'abigail.b@yahoo.com', homeAddress: '50 Adeniran Ogunsanya Surulere', dobDay: 4, dobMonth: 'September', gender: 'Female', membershipStatus: 'New Convert', role: 'Member', dateJoined: new Date().toISOString().split('T')[0] },
      { id: 'up3_' + Date.now(), surname: 'Dare', firstname: 'Timothy', fullName: 'Dare Timothy', whatsappNumber: '+2348097772233', email: 'timothy.d@gmail.com', homeAddress: '7 Commercial Avenue Yaba', dobDay: 22, dobMonth: 'April', gender: 'Male', membershipStatus: 'Under Follow-up', role: 'Member', dateJoined: new Date().toISOString().split('T')[0] },
    ];
    setParsedPreviewMembers(mockParsed);
  };

  const handleProcessMemberBatchImport = () => {
    if (parsedPreviewMembers.length === 0) return;
    setMembers(prev => [...parsedPreviewMembers, ...prev]);
    setUploadSuccessBanner(`Successfully imported ${parsedPreviewMembers.length} parish members into directory!`);
    setParsedPreviewMembers([]);
    setBulkFileName(null);
    setTimeout(() => setUploadSuccessBanner(null), 6000);
  };

  const handleConfirmRoleDepartmentAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleAssignModalMember) return;

    const updatedRole = targetRoleForMember;
    const updatedDept = updatedRole === 'Member' ? null : selectedDeptForMember;
    const ministerTitle = updatedRole === 'Minister' ? selectedTitleForMinister : null;

    setMembers(prev => prev.map(m => {
      if (m.id === roleAssignModalMember.id) {
        return {
          ...m,
          role: updatedRole,
          assignedDepartment: updatedDept,
          ecclesiasticalTitle: ministerTitle
        };
      }
      return m;
    }));

    // If converted to Minister, ensure added to ministers directory
    if (updatedRole === 'Minister') {
      const ministerFullName = `${roleAssignModalMember.surname} ${roleAssignModalMember.firstname}`;
      setMinisters(prev => {
        if (prev.some(m => m.fullName.toLowerCase() === ministerFullName.toLowerCase())) return prev;
        return [...prev, { id: 'm_' + Date.now(), title: selectedTitleForMinister, fullName: ministerFullName }];
      });
    }

    setRoleAssignModalMember(null);
  };

  // Worker Registrations State
  const [workerRegistrations, setWorkerRegistrations] = useState<WorkerRegistration[]>([]);

  // Sync website submissions from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('rccg_workforce_applications');
      if (saved) {
        const parsed: WorkerRegistration[] = JSON.parse(saved);
        setWorkerRegistrations(prev => {
          const existingIds = new Set(prev.map(w => w.id));
          const newItems = parsed.filter(item => !existingIds.has(item.id));
          return [...newItems, ...prev];
        });
      }
    } catch (err) {
      console.error(err);
    }
  }, [userSubTab]);

  // Modals for Worker Follow-up & Certificates
  const [assignModalCandidate, setAssignModalCandidate] = useState<WorkerRegistration | null>(null);
  const [selectedMinisterIdToAssign, setSelectedMinisterIdToAssign] = useState<string>('');

  const [certModalCandidate, setCertModalCandidate] = useState<WorkerRegistration | null>(null);
  const [newCertType, setNewCertType] = useState<'baptismCertName' | 'believersCertName' | 'witCertName'>('baptismCertName');
  const [newCertFileName, setNewCertFileName] = useState('');

  // Worker Application Action Handlers
  const handleConfirmAssignMinister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalCandidate || !selectedMinisterIdToAssign) return;
    const ministerObj = ministers.find(m => m.id === selectedMinisterIdToAssign);
    const ministerName = ministerObj ? `${ministerObj.title} ${ministerObj.fullName}` : 'Assigned Minister';

    setWorkerRegistrations(prev => prev.map(w => {
      if (w.id === assignModalCandidate.id) {
        return {
          ...w,
          assignedMinisterId: selectedMinisterIdToAssign,
          assignedMinisterName: ministerName
        };
      }
      return w;
    }));

    setAssignModalCandidate(null);
    setSelectedMinisterIdToAssign('');
  };

  const handleAdvanceWorkerStage = (workerId: string, nextStage: WorkerRegistration['currentStage'], nextStatus: WorkerRegistration['stageStatus']) => {
    setWorkerRegistrations(prev => prev.map(w => {
      if (w.id === workerId) {
        return {
          ...w,
          currentStage: nextStage,
          stageStatus: nextStatus
        };
      }
      return w;
    }));
  };

  const handleUploadCandidateCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certModalCandidate || !newCertFileName) return;
    setWorkerRegistrations(prev => prev.map(w => {
      if (w.id === certModalCandidate.id) {
        return {
          ...w,
          certificates: {
            ...w.certificates,
            [newCertType]: newCertFileName
          }
        };
      }
      return w;
    }));
    setCertModalCandidate(null);
    setNewCertFileName('');
  };

  // Configured Service Categories
  const [serviceCategories, setServiceCategories] = useState<ServiceCategoryItem[]>([
    { id: 'sc1', name: 'Sunday Service', description: 'Main Lord’s Day Worship Services', colorTheme: 'blue' },
    { id: 'sc2', name: 'Midweek Service', description: 'Tuesday Digging Deep & Thursday Faith Clinic', colorTheme: 'emerald' },
    { id: 'sc3', name: 'Special Program / Vigil', description: 'Holy Ghost Night, monthly vigils, and revival programs', colorTheme: 'emerald' },
    { id: 'sc4', name: 'Youth & Young Adults', description: 'Youth Church & Teenagers Fellowship', colorTheme: 'purple' },
    { id: 'sc5', name: 'Outreach & Evangelism', description: 'Church on the Street and Missions', colorTheme: 'red' }
  ]);

  // Service Types Setup State
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeItem[]>([
    { id: 'st1', name: 'Sunday 1st Service', category: 'Sunday Service', code: 'SUN-01', defaultDay: 'Sunday', defaultTime: '07:30 AM', trackAttendance: true, trackOfferings: true, isActive: true },
    { id: 'st2', name: 'Sunday 2nd Service', category: 'Sunday Service', code: 'SUN-02', defaultDay: 'Sunday', defaultTime: '09:30 AM', trackAttendance: true, trackOfferings: true, isActive: true },
    { id: 'st3', name: 'Digging Deep (Bible Study)', category: 'Midweek Service', code: 'MDW-01', defaultDay: 'Tuesday', defaultTime: '06:00 PM', trackAttendance: true, trackOfferings: true, isActive: true },
    { id: 'st4', name: 'Faith Clinic (Prayer Meeting)', category: 'Midweek Service', code: 'MDW-02', defaultDay: 'Thursday', defaultTime: '06:00 PM', trackAttendance: true, trackOfferings: true, isActive: true },
    { id: 'st5', name: 'Holy Ghost Night / Vigil', category: 'Special Program / Vigil', code: 'SPC-01', defaultDay: 'First Friday', defaultTime: '10:00 PM', trackAttendance: true, trackOfferings: true, isActive: true },
    { id: 'st6', name: 'Thanksgiving & Anointing Service', category: 'Sunday Service', code: 'SUN-03', defaultDay: 'First Sunday', defaultTime: '08:30 AM', trackAttendance: true, trackOfferings: true, isActive: true }
  ]);

  // Offering Categories Setup State
  const [offeringCategories, setOfferingCategories] = useState<OfferingCategoryItem[]>([
    { id: 'oc1', name: 'Sunday / Main Service Offering', code: 'OFF-01', isActive: true },
    { id: 'oc2', name: 'Tithe', code: 'TTH-01', isActive: true },
    { id: 'oc3', name: 'Thanksgiving Offering', code: 'THK-01', isActive: true },
    { id: 'oc4', name: 'Building Project Fund', code: 'BLD-01', isActive: true },
    { id: 'oc5', name: 'Missions & Evangelism', code: 'MIS-01', isActive: true },
    { id: 'oc6', name: 'Welfare & Mercy Fund', code: 'WLF-01', isActive: true }
  ]);

  // Ministers Directory Setup State
  const [ministers, setMinisters] = useState<Minister[]>([]);

  // Departments Setup State
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);

  // Modal Visibility States
  const [isAddSetupModalOpen, setIsAddSetupModalOpen] = useState(false);
  const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = useState(false);

  // Detailed Service Type Modal Form State
  const [modalServiceName, setModalServiceName] = useState('');
  const [modalServiceCategory, setModalServiceCategory] = useState('Sunday Service');
  const [modalServiceCode, setModalServiceCode] = useState('');
  const [modalDefaultDay, setModalDefaultDay] = useState('Sunday');
  const [modalDefaultTime, setModalDefaultTime] = useState('08:00 AM');
  const [modalLeadMinister, setModalLeadMinister] = useState('');
  const [modalTrackAttendance, setModalTrackAttendance] = useState(true);
  const [modalTrackOfferings, setModalTrackOfferings] = useState(true);
  const [modalDescription, setModalDescription] = useState('');

  // New Category Inline Modal State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');

  // Service Category Edit & Delete State
  const [editingServiceCategory, setEditingServiceCategory] = useState<ServiceCategoryItem | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryDescription, setEditCategoryDescription] = useState('');
  const [isEditServiceCategoryModalOpen, setIsEditServiceCategoryModalOpen] = useState(false);

  // Service Type Edit & Delete State
  const [editingServiceType, setEditingServiceType] = useState<ServiceTypeItem | null>(null);
  const [editServiceName, setEditServiceName] = useState('');
  const [editServiceCategory, setEditServiceCategory] = useState('');
  const [editServiceCode, setEditServiceCode] = useState('');
  const [editServiceDay, setEditServiceDay] = useState('');
  const [editServiceTime, setEditServiceTime] = useState('');
  const [editServiceTrackAttendance, setEditServiceTrackAttendance] = useState(true);
  const [editServiceTrackOfferings, setEditServiceTrackOfferings] = useState(true);
  const [editServiceDescription, setEditServiceDescription] = useState('');
  const [isEditServiceTypeModalOpen, setIsEditServiceTypeModalOpen] = useState(false);

  // Setup Inline Inputs
  const [showAddSetupForm, setShowAddSetupForm] = useState(false);

  const [newOfferingName, setNewOfferingName] = useState('');
  const [newOfferingCode, setNewOfferingCode] = useState('');

  // Offering Category Edit & Delete State
  const [editingOfferingCategory, setEditingOfferingCategory] = useState<OfferingCategoryItem | null>(null);
  const [editOfferingName, setEditOfferingName] = useState('');
  const [editOfferingCode, setEditOfferingCode] = useState('');
  const [isEditOfferingModalOpen, setIsEditOfferingModalOpen] = useState(false);

  const [newMinisterTitle, setNewMinisterTitle] = useState('Pastor');
  const [newMinisterName, setNewMinisterName] = useState('');

  const [newDepartmentName, setNewDepartmentName] = useState('');
  const [newDepartmentCode, setNewDepartmentCode] = useState('');
  const [newDepartmentHod, setNewDepartmentHod] = useState('');
  const [newDepartmentSchedule, setNewDepartmentSchedule] = useState('');
  const [newDepartmentDescription, setNewDepartmentDescription] = useState('');

  // Department Edit & Delete State
  const [editingDepartment, setEditingDepartment] = useState<DepartmentItem | null>(null);
  const [editDepartmentName, setEditDepartmentName] = useState('');
  const [editDepartmentCode, setEditDepartmentCode] = useState('');
  const [editDepartmentHod, setEditDepartmentHod] = useState('');
  const [editDepartmentSchedule, setEditDepartmentSchedule] = useState('');
  const [editDepartmentDescription, setEditDepartmentDescription] = useState('');
  const [isEditDepartmentModalOpen, setIsEditDepartmentModalOpen] = useState(false);
  const [editDepartmentLeadershipCouncil, setEditDepartmentLeadershipCouncil] = useState<LeadershipCouncilMember[]>([]);
  const [newExecPersonName, setNewExecPersonName] = useState('');
  const [newExecRoleTitle, setNewExecRoleTitle] = useState('Youth Executive');

  const [users, setUsers] = useState<User[]>([
    { id: 'u0', fullName: 'Super Administrator', email: 'neotroltd@gmail.com', phone: '+2348000000000', role: 'SuperAdmin', mustChangePassword: false, isActive: true }
  ]);

  const [reports, setReports] = useState<ServiceReport[]>([]);

  // --- PARISH EVENTS & CONFERENCES STATE ---
  const [events, setEvents] = useState<ParishEventItem[]>(() => {
    try {
      const cached = localStorage.getItem('rccg_parish_events_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch { }
    return INITIAL_ADMIN_EVENTS;
  });
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ParishEventItem | null>(null);
  const [eventSearchQuery, setEventSearchQuery] = useState('');
  const [eventCategoryFilter, setEventCategoryFilter] = useState('All');
  const [eventStatusFilter, setEventStatusFilter] = useState('All');

  // Event Gallery Manager Modal State
  const [galleryModalEvent, setGalleryModalEvent] = useState<ParishEventItem | null>(null);
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState<boolean>(false);

  const handleOpenGalleryModal = (ev: ParishEventItem) => {
    setGalleryModalEvent(ev);
    setIsGalleryModalOpen(true);
  };

  const handleCloseGalleryModal = () => {
    setIsGalleryModalOpen(false);
    setGalleryModalEvent(null);
  };

  const handleCoverPhotoUpdated = (newCoverUrl: string) => {
    if (!galleryModalEvent) return;
    setEvents((prev) =>
      prev.map((e) => (e.id === galleryModalEvent.id ? { ...e, coverImageUrl: newCoverUrl } : e))
    );
    setGalleryModalEvent((prev) => (prev ? { ...prev, coverImageUrl: newCoverUrl } : null));
  };

  // Event Form State
  const [formEventTitle, setFormEventTitle] = useState('');
  const [formEventTheme, setFormEventTheme] = useState('');
  const [formEventDescription, setFormEventDescription] = useState('');
  const [formEventCoverImageUrl, setFormEventCoverImageUrl] = useState('/event_praise_night.jpg');
  const [formEventCoverImageMode, setFormEventCoverImageMode] = useState<'upload' | 'url'>('upload');
  const [uploadedFlyerFileName, setUploadedFlyerFileName] = useState<string | null>(null);
  const [uploadedFlyerFileSize, setUploadedFlyerFileSize] = useState<string | null>(null);
  const [formEventDate, setFormEventDate] = useState('2026-10-24');
  const [formEventTimeString, setFormEventTimeString] = useState('Friday, October 24, 2026 • 9:00 PM GMT');
  const [formEventIsMultiDay, setFormEventIsMultiDay] = useState(false);
  const [formEventDailySchedules, setFormEventDailySchedules] = useState<EventDailyScheduleItem[]>([
    { dayNumber: 1, date: '2026-10-24', timeString: 'Friday, 6:00 PM GMT', sessionTitle: 'Opening Revival Service' },
    { dayNumber: 2, date: '2026-10-25', timeString: 'Saturday, 10:00 AM & 5:00 PM GMT', sessionTitle: 'Word & Impartation' },
    { dayNumber: 3, date: '2026-10-26', timeString: 'Sunday, 8:00 AM GMT', sessionTitle: 'Grand Thanksgiving' }
  ]);
  const [formEventVenue, setFormEventVenue] = useState('Main Sanctuary Auditorium, RCCG Glorious Church Parish');
  const [formEventCategory, setFormEventCategory] = useState('Praise & Worship');
  const [formEventIsFeatured, setFormEventIsFeatured] = useState(true);
  const [formEventRegistrationRequired, setFormEventRegistrationRequired] = useState(true);
  const [formEventStatus, setFormEventStatus] = useState<'Upcoming' | 'Completed' | 'Cancelled' | 'Draft'>('Upcoming');
  const [hasLocalDraft, setHasLocalDraft] = useState(false);
  const [localDraftTitle, setLocalDraftTitle] = useState<string>('');
  const [formEventMaxCapacity, setFormEventMaxCapacity] = useState<number | ''>('');
  const [formEventSpeakers, setFormEventSpeakers] = useState<EventSpeakerItem[]>([
    {
      fullName: 'Pastor (Dr.) Taiwo Adetunji',
      ecclesiasticalTitle: 'Pastor (Dr.)',
      ministryRole: 'Host Pastor & Convener',
      photoUrl: '/dr_taiwo_adetunji.jpg',
      organization: 'RCCG Glorious Church',
      shortBio: 'Pastor-in-Charge of RCCG Glorious Church Parish.'
    }
  ]);

  const handleFlyerFileUpload = (file: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showNotification('Please upload a valid image file (.png, .jpg, .jpeg, .webp).', 'error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showNotification('Flyer file size exceeds 10MB limit. Please upload an optimized image.', 'error');
      return;
    }

    const fileSizeStr = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
    setUploadedFlyerFileName(file.name);
    setUploadedFlyerFileSize(fileSizeStr);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormEventCoverImageUrl(reader.result);
        showNotification(`Event flyer "${file.name}" loaded successfully!`, 'success');
      }
    };
    reader.onerror = () => {
      showNotification('Failed to read flyer image file.', 'error');
    };
    reader.readAsDataURL(file);
  };

  useQuery({
    queryKey: ['events', activeTab],
    queryFn: async () => {
      const res = await api.get<any[]>('/Events');
      if (res.success && Array.isArray(res.data)) {
        setEvents(res.data);
        try {
          localStorage.setItem('rccg_parish_events_cache', JSON.stringify(res.data));
          window.dispatchEvent(new CustomEvent('cms:events_updated', { detail: res.data }));
        } catch { }
      }
      return res.data ?? [];
    },
  });


  const handleOpenAddEventModal = () => {
    setEditingEvent(null);
    setFormEventTitle('');
    setFormEventTheme('');
    setFormEventDescription('');
    setFormEventCoverImageUrl('/event_praise_night.jpg');
    setUploadedFlyerFileName(null);
    setUploadedFlyerFileSize(null);
    setFormEventCoverImageMode('upload');
    const defaultDate = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const day2 = new Date(Date.now() + 8 * 86400000).toISOString().split('T')[0];
    const day3 = new Date(Date.now() + 9 * 86400000).toISOString().split('T')[0];
    setFormEventDate(defaultDate);
    setFormEventIsMultiDay(false);
    setFormEventDailySchedules([
      { dayNumber: 1, date: defaultDate, timeString: 'Friday, 6:00 PM GMT', sessionTitle: 'Opening Revival Service' },
      { dayNumber: 2, date: day2, timeString: 'Saturday, 10:00 AM & 5:00 PM GMT', sessionTitle: 'Workshops & Word Encounter' },
      { dayNumber: 3, date: day3, timeString: 'Sunday, 8:00 AM GMT', sessionTitle: 'Grand Thanksgiving Service' }
    ]);
    setFormEventTimeString('Friday, 6:00 PM GMT');
    setFormEventVenue('Main Sanctuary Auditorium, RCCG Glorious Church Parish');
    setFormEventCategory('Praise & Worship');
    setFormEventIsFeatured(true);
    setFormEventRegistrationRequired(true);
    setFormEventStatus('Upcoming');
    setFormEventMaxCapacity(''); // Seating capacity is strictly optional!
    setFormEventSpeakers([
      {
        fullName: 'Pastor (Dr.) Taiwo Adetunji',
        ecclesiasticalTitle: 'Pastor (Dr.)',
        ministryRole: 'Host Pastor & Convener',
        photoUrl: '/dr_taiwo_adetunji.jpg',
        organization: 'RCCG Glorious Church',
        shortBio: 'Pastor-in-Charge of RCCG Glorious Church Parish.'
      }
    ]);
    // Check if there is an uncommitted draft in localStorage
    try {
      const savedDraft = localStorage.getItem('rccg_event_form_draft');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && (parsed.title || parsed.description || parsed.theme)) {
          setHasLocalDraft(true);
          setLocalDraftTitle(parsed.title || 'Untitled Draft Event');
        } else {
          setHasLocalDraft(false);
        }
      } else {
        setHasLocalDraft(false);
      }
    } catch {
      setHasLocalDraft(false);
    }

    setIsEventModalOpen(true);
  };

  const handleRestoreLocalDraft = () => {
    try {
      const savedDraft = localStorage.getItem('rccg_event_form_draft');
      if (!savedDraft) return;
      const d = JSON.parse(savedDraft);
      if (d.title !== undefined) setFormEventTitle(d.title);
      if (d.theme !== undefined) setFormEventTheme(d.theme);
      if (d.description !== undefined) setFormEventDescription(d.description);
      if (d.coverImageUrl) setFormEventCoverImageUrl(d.coverImageUrl);
      if (d.eventDate) setFormEventDate(d.eventDate);
      if (d.timeString) setFormEventTimeString(d.timeString);
      if (d.venue !== undefined) setFormEventVenue(d.venue);
      if (d.category) setFormEventCategory(d.category);
      if (d.isFeatured !== undefined) setFormEventIsFeatured(d.isFeatured);
      if (d.registrationRequired !== undefined) setFormEventRegistrationRequired(d.registrationRequired);
      if (d.status) setFormEventStatus(d.status);
      if (d.maxCapacity !== undefined) setFormEventMaxCapacity(d.maxCapacity);
      if (d.isMultiDay !== undefined) setFormEventIsMultiDay(d.isMultiDay);
      if (d.dailySchedules && Array.isArray(d.dailySchedules)) setFormEventDailySchedules(d.dailySchedules);
      if (d.speakers && Array.isArray(d.speakers)) setFormEventSpeakers(d.speakers);
      setHasLocalDraft(false);
      showNotification('Restored draft from previous session!', 'success');
    } catch {
      showNotification('Failed to restore saved draft', 'error');
    }
  };

  const handleDiscardLocalDraft = () => {
    localStorage.removeItem('rccg_event_form_draft');
    setHasLocalDraft(false);
    showNotification('Local draft discarded.');
  };

  useEffect(() => {
    if (isEventModalOpen && !editingEvent) {
      if (formEventTitle.trim() || formEventTheme.trim() || formEventDescription.trim()) {
        const draftObj = {
          title: formEventTitle,
          theme: formEventTheme,
          description: formEventDescription,
          coverImageUrl: formEventCoverImageUrl,
          eventDate: formEventDate,
          timeString: formEventTimeString,
          venue: formEventVenue,
          category: formEventCategory,
          isFeatured: formEventIsFeatured,
          registrationRequired: formEventRegistrationRequired,
          status: formEventStatus,
          maxCapacity: formEventMaxCapacity,
          isMultiDay: formEventIsMultiDay,
          dailySchedules: formEventDailySchedules,
          speakers: formEventSpeakers,
          savedAt: new Date().toISOString()
        };
        try {
          localStorage.setItem('rccg_event_form_draft', JSON.stringify(draftObj));
        } catch { }
      }
    }
  }, [
    isEventModalOpen,
    editingEvent,
    formEventTitle,
    formEventTheme,
    formEventDescription,
    formEventCoverImageUrl,
    formEventDate,
    formEventTimeString,
    formEventVenue,
    formEventCategory,
    formEventIsFeatured,
    formEventRegistrationRequired,
    formEventStatus,
    formEventMaxCapacity,
    formEventIsMultiDay,
    formEventDailySchedules,
    formEventSpeakers
  ]);

  const handleOpenEditEventModal = (ev: ParishEventItem) => {
    setHasLocalDraft(false);
    setEditingEvent(ev);
    setFormEventTitle(ev.title);
    setFormEventTheme(ev.theme || '');
    setFormEventDescription(ev.description || '');
    setFormEventCoverImageUrl(ev.coverImageUrl || '/event_praise_night.jpg');
    setUploadedFlyerFileName(null);
    setUploadedFlyerFileSize(null);
    setFormEventCoverImageMode(ev.coverImageUrl?.startsWith('data:') ? 'upload' : 'url');
    const evDateStr = ev.eventDate ? ev.eventDate.split('T')[0] : '';
    setFormEventDate(evDateStr);
    setFormEventTimeString(ev.timeString || '');
    setFormEventVenue(ev.venue || '');
    setFormEventCategory(ev.category || 'General');
    setFormEventIsFeatured(ev.isFeatured);
    setFormEventRegistrationRequired(ev.registrationRequired);
    setFormEventStatus(ev.status);
    setFormEventMaxCapacity(ev.maxCapacity !== undefined && ev.maxCapacity !== null ? ev.maxCapacity : '');

    const hasMultiDays = ev.isMultiDay || (ev.dailySchedules && ev.dailySchedules.length > 1) || (ev.timeString && (ev.timeString.includes('Day 1') || ev.timeString.includes('|')));
    setFormEventIsMultiDay(!!hasMultiDays);

    if (ev.dailySchedules && ev.dailySchedules.length > 0) {
      setFormEventDailySchedules(ev.dailySchedules.map(d => ({ ...d })));
    } else if (hasMultiDays) {
      setFormEventDailySchedules(parseScheduleFromString(ev.timeString, evDateStr));
    } else {
      const d1 = evDateStr || new Date().toISOString().split('T')[0];
      const nextD = new Date(d1);
      nextD.setDate(nextD.getDate() + 1);
      const d2 = nextD.toISOString().split('T')[0];
      nextD.setDate(nextD.getDate() + 1);
      const d3 = nextD.toISOString().split('T')[0];
      setFormEventDailySchedules([
        { dayNumber: 1, date: d1, timeString: ev.timeString || 'Friday, 6:00 PM GMT', sessionTitle: 'Main Service' },
        { dayNumber: 2, date: d2, timeString: 'Saturday, 10:00 AM & 5:00 PM GMT', sessionTitle: 'Session 2' },
        { dayNumber: 3, date: d3, timeString: 'Sunday, 8:00 AM GMT', sessionTitle: 'Grand Service' }
      ]);
    }

    setFormEventSpeakers(
      ev.speakers && ev.speakers.length > 0
        ? ev.speakers.map(s => ({ ...s }))
        : [
          {
            fullName: '',
            ecclesiasticalTitle: 'Pastor',
            ministryRole: 'Guest Speaker',
            photoUrl: '',
            organization: '',
            shortBio: ''
          }
        ]
    );
    setIsEventModalOpen(true);
  };

  const handleAddDailyScheduleRow = () => {
    setFormEventDailySchedules(prev => {
      const last = prev[prev.length - 1];
      let nextDate = formEventDate;
      if (last && last.date) {
        try {
          const parts = last.date.split('-');
          if (parts.length === 3) {
            const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
            d.setDate(d.getDate() + 1);
            nextDate = d.toISOString().split('T')[0];
          }
        } catch { }
      }
      const updated = [
        ...prev,
        {
          dayNumber: prev.length + 1,
          date: nextDate,
          timeString: '6:00 PM GMT',
          sessionTitle: ''
        }
      ];
      setFormEventTimeString(formatMultiDaySummary(updated));
      return updated;
    });
  };

  const handleRemoveDailyScheduleRow = (index: number) => {
    setFormEventDailySchedules(prev => {
      const filtered = prev.filter((_, idx) => idx !== index);
      const reindexed = filtered.map((item, idx) => ({ ...item, dayNumber: idx + 1 }));
      setFormEventTimeString(formatMultiDaySummary(reindexed));
      return reindexed;
    });
  };

  const handleDailyScheduleChange = (index: number, field: keyof EventDailyScheduleItem, value: any) => {
    setFormEventDailySchedules(prev => {
      const updated = prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item));
      if (index === 0 && field === 'date') {
        setFormEventDate(value);
      }
      setFormEventTimeString(formatMultiDaySummary(updated));
      return updated;
    });
  };

  const handleSetPresetMultiDay = (dayCount: number) => {
    const startDateStr = formEventDate || new Date().toISOString().split('T')[0];
    const parts = startDateStr.split('-');
    const baseDate = parts.length === 3
      ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      : new Date();

    const presets: EventDailyScheduleItem[] = [];
    for (let i = 0; i < dayCount; i++) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const defaultTime = i === 0 ? 'Friday, 6:00 PM GMT' : i === 1 ? 'Saturday, 10:00 AM & 5:00 PM GMT' : 'Sunday, 8:00 AM GMT';
      const defaultTitle = i === 0 ? 'Opening Revival & Encounter' : i === 1 ? 'Workshops & Word Impartation' : 'Grand Thanksgiving & Anointing';
      presets.push({
        dayNumber: i + 1,
        date: dateStr,
        timeString: defaultTime,
        sessionTitle: defaultTitle
      });
    }
    setFormEventIsMultiDay(true);
    setFormEventDailySchedules(presets);
    setFormEventTimeString(formatMultiDaySummary(presets));
  };

  const handleAddSpeakerRow = () => {
    setFormEventSpeakers(prev => [
      ...prev,
      {
        fullName: '',
        ecclesiasticalTitle: 'Pastor',
        ministryRole: 'Guest Speaker',
        photoUrl: '',
        organization: '',
        shortBio: '',
        displayOrder: prev.length + 1
      }
    ]);
  };

  const handleRemoveSpeakerRow = (index: number) => {
    setFormEventSpeakers(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleSpeakerChange = (index: number, field: keyof EventSpeakerItem, value: any) => {
    setFormEventSpeakers(prev =>
      prev.map((spk, idx) => (idx === index ? { ...spk, [field]: value } : spk))
    );
  };

  const handleSaveEvent = async (e?: React.FormEvent, isDraftAction: boolean = false) => {
    if (e) e.preventDefault();

    // Validation
    if (isDraftAction) {
      if (!formEventTitle.trim()) {
        showNotification('Please enter at least an Event Title to save as draft.', 'error');
        return;
      }
    } else {
      if (!formEventTitle.trim() || !formEventVenue.trim()) {
        showNotification('Event Title and Venue are required to publish.', 'error');
        return;
      }
    }

    const validSpeakers = formEventSpeakers.filter(s => s.fullName && s.fullName.trim() !== '');

    let effectiveDate = formEventDate ? new Date(formEventDate).toISOString() : new Date().toISOString();
    let effectiveTimeString = formEventTimeString.trim();
    let effectiveEndDate: string | undefined = undefined;

    if (formEventIsMultiDay && formEventDailySchedules.length > 0) {
      if (formEventDailySchedules[0].date) {
        effectiveDate = new Date(formEventDailySchedules[0].date).toISOString();
      }
      effectiveEndDate = formEventDailySchedules[formEventDailySchedules.length - 1].date;
      if (!effectiveTimeString) {
        effectiveTimeString = formatMultiDaySummary(formEventDailySchedules);
      }
    }

    // Determine target lifecycle status
    let targetStatus: 'Upcoming' | 'Completed' | 'Cancelled' | 'Draft';
    if (isDraftAction) {
      targetStatus = 'Draft';
    } else {
      targetStatus = formEventStatus === 'Draft' ? 'Upcoming' : formEventStatus;
    }

    const effectiveVenue = formEventVenue.trim() || (isDraftAction ? 'To be announced / Parish Sanctuary (Draft)' : 'Main Sanctuary Auditorium');

    const eventPayload: Partial<ParishEventItem> = {
      title: formEventTitle.trim(),
      theme: formEventTheme.trim(),
      description: formEventDescription.trim(),
      coverImageUrl: formEventCoverImageUrl.trim() || '/event_praise_night.jpg',
      eventDate: effectiveDate,
      endDate: effectiveEndDate,
      timeString: effectiveTimeString,
      venue: effectiveVenue,
      category: formEventCategory.trim(),
      isFeatured: formEventIsFeatured,
      registrationRequired: formEventRegistrationRequired,
      status: targetStatus,
      maxCapacity: (formEventMaxCapacity !== '' && !isNaN(Number(formEventMaxCapacity))) ? Number(formEventMaxCapacity) : undefined,
      isMultiDay: formEventIsMultiDay,
      dailySchedules: formEventIsMultiDay ? formEventDailySchedules : undefined,
      speakers: validSpeakers
    };

    // Clear local auto-save cache since we are saving explicitly
    try {
      localStorage.removeItem('rccg_event_form_draft');
      setHasLocalDraft(false);
    } catch { }

    if (editingEvent) {
      const updatedEvent: ParishEventItem = {
        ...editingEvent,
        ...eventPayload
      } as ParishEventItem;

      setEvents(prev => {
        const next = prev.map(ev => ev.id === editingEvent.id ? updatedEvent : ev);
        try {
          localStorage.setItem('rccg_parish_events_cache', JSON.stringify(next));
          window.dispatchEvent(new CustomEvent('cms:events_updated', { detail: next }));
        } catch { }
        return next;
      });

      const successMsg = isDraftAction
        ? `Event draft "${updatedEvent.title}" updated!`
        : (editingEvent.status === 'Draft' && targetStatus === 'Upcoming')
          ? `Draft "${updatedEvent.title}" is now published live!`
          : `Event "${updatedEvent.title}" updated successfully!`;

      showNotification(successMsg, 'success');
      setIsEventModalOpen(false);

      try {
        const res = await api.put<ParishEventItem>(`/Events/${editingEvent.id}`, eventPayload);
        if (res.success && res.data) {
          const serverSaved = res.data;
          setEvents(prev => {
            const next = prev.map(ev => (ev.id === editingEvent.id || ev.id === serverSaved.id) ? { ...ev, ...serverSaved } : ev);
            try {
              localStorage.setItem('rccg_parish_events_cache', JSON.stringify(next));
              window.dispatchEvent(new CustomEvent('cms:events_updated', { detail: next }));
            } catch { }
            return next;
          });
          showNotification(isDraftAction ? `Draft saved to central database!` : `Event updated in central database!`, 'success');
        }
      } catch (err) {
        console.warn('API update offline, saved locally');
      }
    } else {
      const newId = 'evt-' + Date.now();
      const newEvent: ParishEventItem = {
        id: newId,
        ...eventPayload
      } as ParishEventItem;

      setEvents(prev => {
        const next = [newEvent, ...prev];
        try {
          localStorage.setItem('rccg_parish_events_cache', JSON.stringify(next));
          window.dispatchEvent(new CustomEvent('cms:events_updated', { detail: next }));
        } catch { }
        return next;
      });

      const successMsg = isDraftAction
        ? `Event "${newEvent.title}" saved as Draft. You can return to complete or publish it anytime!`
        : `Parish Event "${newEvent.title}" published!`;

      showNotification(successMsg, 'success');
      setIsEventModalOpen(false);

      try {
        const res = await api.post<ParishEventItem>('/Events', eventPayload);
        if (res.success && res.data) {
          const serverSaved = res.data;
          setEvents(prev => {
            const next = prev.map(ev => ev.id === newId ? { ...ev, ...serverSaved } : ev);
            try {
              localStorage.setItem('rccg_parish_events_cache', JSON.stringify(next));
              window.dispatchEvent(new CustomEvent('cms:events_updated', { detail: next }));
            } catch { }
            return next;
          });
          showNotification(isDraftAction ? `Draft event saved to central database!` : `Parish Event saved to central database!`, 'success');
        }
      } catch (err) {
        console.warn('API post offline, saved locally');
      }
    }
  };

  const handleQuickPublishDraft = async (ev: ParishEventItem) => {
    if (!ev.venue || ev.venue.includes('(Draft)')) {
      showNotification(`Please review and specify a confirmed venue before publishing "${ev.title}".`, 'error');
      handleOpenEditEventModal(ev);
      return;
    }

    const updated: ParishEventItem = {
      ...ev,
      status: 'Upcoming'
    };

    setEvents(prev => {
      const next = prev.map(e => e.id === ev.id ? updated : e);
      try {
        localStorage.setItem('rccg_parish_events_cache', JSON.stringify(next));
        window.dispatchEvent(new CustomEvent('cms:events_updated', { detail: next }));
      } catch { }
      return next;
    });
    showNotification(`Parish Event "${ev.title}" is now published live to the church portal!`, 'success');

    try {
      await api.put(`/Events/${ev.id}`, { ...ev, status: 'Upcoming' });
    } catch {
      console.warn('API offline, updated locally');
    }
  };

  const handleDeleteEvent = (id: string, title: string) => {
    askConfirmation({
      title: 'Delete Parish Event',
      message: `Are you sure you want to delete "${title}"? All scheduled guest speakers and registration capacities will be removed.`,
      confirmText: 'Yes, Delete',
      type: 'danger',
      onConfirm: async () => {
        setEvents(prev => {
          const next = prev.filter(e => e.id !== id);
          try {
            localStorage.setItem('rccg_parish_events_cache', JSON.stringify(next));
            window.dispatchEvent(new CustomEvent('cms:events_updated', { detail: next }));
          } catch { }
          return next;
        });
        showNotification(`Event "${title}" has been removed.`);
        try {
          await api.delete(`/Events/${id}`);
        } catch { }
      }
    });
  };

  // Notifications
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  // Reusable Modern Confirmation Alert Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => { }
  });

  const askConfirmation = ({
    title = 'Confirm Action',
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    type = 'danger',
    onConfirm
  }: {
    title?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
  }) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmText,
      cancelText,
      type,
      onConfirm
    });
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showNotification('Image file size must be under 5MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setOrg((prev) => ({ ...prev, logoUrl: event.target!.result as string }));
        showNotification('Parish Logo uploaded successfully!');
      }
    };
    reader.readAsDataURL(file);
  };

  // --- SETUP CREATION HANDLERS ---
  const handleSaveServiceTypeModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalServiceName.trim()) {
      showNotification('Service Type Name is required.', 'error');
      return;
    }

    const code = modalServiceCode.trim() || modalServiceName.trim().slice(0, 3).toUpperCase() + '-0' + (serviceTypes.length + 1);

    const newItem: ServiceTypeItem = {
      id: 'st_' + Date.now(),
      name: modalServiceName.trim(),
      category: modalServiceCategory,
      code: code,
      defaultDay: modalDefaultDay,
      defaultTime: modalDefaultTime,
      leadMinisterId: modalLeadMinister,
      trackAttendance: modalTrackAttendance,
      trackOfferings: modalTrackOfferings,
      description: modalDescription.trim(),
      isActive: true
    };

    setServiceTypes([newItem, ...serviceTypes]);
    showNotification(`Service Type "${newItem.name}" (${newItem.category}) configured successfully!`);

    setModalServiceName('');
    setModalServiceCode('');
    setModalDescription('');
    setIsAddSetupModalOpen(false);

    try {
      await api.post('/Setup/service-types', { name: newItem.name, category: newItem.category, isActive: true });
    } catch { }
  };

  const handleSaveCategoryModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      showNotification('Category Name is required.', 'error');
      return;
    }

    const newCat: ServiceCategoryItem = {
      id: 'sc_' + Date.now(),
      name: newCategoryName.trim(),
      description: newCategoryDescription.trim() || 'Custom Parish Service Category',
      colorTheme: 'blue'
    };

    setServiceCategories([...serviceCategories, newCat]);
    setModalServiceCategory(newCat.name);
    showNotification(`New Service Category "${newCat.name}" created!`);
    setNewCategoryName('');
    setNewCategoryDescription('');
    setIsAddCategoryModalOpen(false);
  };

  // --- Service Category Handlers ---
  const handleStartEditServiceCategory = (cat: ServiceCategoryItem) => {
    setEditingServiceCategory(cat);
    setEditCategoryName(cat.name);
    setEditCategoryDescription(cat.description || '');
    setIsEditServiceCategoryModalOpen(true);
  };

  const handleUpdateServiceCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingServiceCategory) return;
    if (!editCategoryName.trim()) {
      showNotification('Category name is required.', 'error');
      return;
    }

    const updated: ServiceCategoryItem = {
      ...editingServiceCategory,
      name: editCategoryName.trim(),
      description: editCategoryDescription.trim() || 'Parish Service Category'
    };

    setServiceCategories((prev) => prev.map((item) => (item.id === editingServiceCategory.id ? updated : item)));
    showNotification(`Service Category "${updated.name}" updated successfully!`);
    setIsEditServiceCategoryModalOpen(false);
    setEditingServiceCategory(null);
  };

  const handleDeleteServiceCategory = (id: string, name: string) => {
    askConfirmation({
      title: 'Delete Service Category',
      message: `Are you sure you want to delete the service category "${name}"?`,
      confirmText: 'Yes, Delete',
      type: 'danger',
      onConfirm: () => {
        setServiceCategories((prev) => prev.filter((item) => item.id !== id));
        showNotification(`Service Category "${name}" deleted.`);
      }
    });
  };

  // --- Service Type Handlers ---
  const handleStartEditServiceType = (st: ServiceTypeItem) => {
    setEditingServiceType(st);
    setEditServiceName(st.name);
    setEditServiceCategory(st.category);
    setEditServiceCode(st.code || '');
    setEditServiceDay(st.defaultDay || '');
    setEditServiceTime(st.defaultTime || '');
    setEditServiceTrackAttendance(st.trackAttendance);
    setEditServiceTrackOfferings(st.trackOfferings);
    setEditServiceDescription(st.description || '');
    setIsEditServiceTypeModalOpen(true);
  };

  const handleUpdateServiceType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingServiceType) return;
    if (!editServiceName.trim()) {
      showNotification('Service type name is required.', 'error');
      return;
    }

    const updatedCode = editServiceCode.trim() || editServiceName.trim().slice(0, 3).toUpperCase() + '-01';
    const updated: ServiceTypeItem = {
      ...editingServiceType,
      name: editServiceName.trim(),
      category: editServiceCategory,
      code: updatedCode,
      defaultDay: editServiceDay.trim() || undefined,
      defaultTime: editServiceTime.trim() || undefined,
      trackAttendance: editServiceTrackAttendance,
      trackOfferings: editServiceTrackOfferings,
      description: editServiceDescription.trim() || undefined
    };

    setServiceTypes((prev) => prev.map((item) => (item.id === editingServiceType.id ? updated : item)));
    showNotification(`Service Type "${updated.name}" updated successfully!`);
    setIsEditServiceTypeModalOpen(false);
    setEditingServiceType(null);

    try {
      await api.put(`/Setup/service-types/${editingServiceType.id}`, updated);
    } catch { }
  };

  const handleDeleteServiceType = async (id: string, name: string) => {
    askConfirmation({
      title: 'Delete Service Type',
      message: `Are you sure you want to delete the service type "${name}"?`,
      confirmText: 'Yes, Delete',
      type: 'danger',
      onConfirm: async () => {
        setServiceTypes((prev) => prev.filter((item) => item.id !== id));
        showNotification(`Service Type "${name}" deleted.`);

        try {
          await api.delete(`/Setup/service-types/${id}`);
        } catch { }
      }
    });
  };

  const handleAddOfferingCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfferingName.trim()) {
      showNotification('Offering category name is required.', 'error');
      return;
    }

    const code = newOfferingCode.trim() || newOfferingName.trim().slice(0, 4).toUpperCase();
    const newItem: OfferingCategoryItem = {
      id: 'oc_' + Date.now(),
      name: newOfferingName.trim(),
      code: code,
      isActive: true
    };

    setOfferingCategories([newItem, ...offeringCategories]);
    showNotification(`Offering Category "${newItem.name}" (${code}) added successfully!`);
    setNewOfferingName('');
    setNewOfferingCode('');
    setShowAddSetupForm(false);

    try {
      await api.post('/Setup/offering-categories', { name: newItem.name, code: code, isActive: true });
    } catch { }
  };

  const handleStartEditOfferingCategory = (oc: OfferingCategoryItem) => {
    setEditingOfferingCategory(oc);
    setEditOfferingName(oc.name);
    setEditOfferingCode(oc.code);
    setIsEditOfferingModalOpen(true);
  };

  const handleUpdateOfferingCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOfferingCategory) return;
    if (!editOfferingName.trim()) {
      showNotification('Offering category name is required.', 'error');
      return;
    }

    const updatedCode = editOfferingCode.trim() || editOfferingName.trim().slice(0, 4).toUpperCase();
    const updatedItem: OfferingCategoryItem = {
      ...editingOfferingCategory,
      name: editOfferingName.trim(),
      code: updatedCode
    };

    setOfferingCategories((prev) =>
      prev.map((item) => (item.id === editingOfferingCategory.id ? updatedItem : item))
    );

    showNotification(`Offering Category "${updatedItem.name}" updated successfully!`);
    setIsEditOfferingModalOpen(false);
    setEditingOfferingCategory(null);

    try {
      await api.put(`/Setup/offering-categories/${editingOfferingCategory.id}`, { name: updatedItem.name, code: updatedCode, isActive: true });
    } catch { }
  };

  const handleDeleteOfferingCategory = async (id: string, name: string) => {
    askConfirmation({
      title: 'Delete Offering Category',
      message: `Are you sure you want to delete the offering category "${name}"?`,
      confirmText: 'Yes, Delete',
      type: 'danger',
      onConfirm: async () => {
        setOfferingCategories((prev) => prev.filter((item) => item.id !== id));
        showNotification(`Offering Category "${name}" deleted successfully.`);

        try {
          await api.delete(`/Setup/offering-categories/${id}`);
        } catch { }
      }
    });
  };

  const handleAddMinister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMinisterName.trim()) {
      showNotification('Minister full name is required.', 'error');
      return;
    }

    const newItem: Minister = {
      id: 'm_' + Date.now(),
      title: newMinisterTitle,
      fullName: `${newMinisterTitle} ${newMinisterName.trim()}`
    };

    setMinisters([newItem, ...ministers]);
    showNotification(`Minister "${newItem.fullName}" added to parish directory!`);
    setNewMinisterName('');
    setShowAddSetupForm(false);

    try {
      await api.post('/Setup/ministers', { title: newItem.title, fullName: newItem.fullName });
    } catch { }
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDepartmentName.trim()) {
      showNotification('Department name is required.', 'error');
      return;
    }

    const code = newDepartmentCode.trim() || newDepartmentName.trim().slice(0, 3).toUpperCase() + '-01';
    const newDep: DepartmentItem = {
      id: 'd_' + Date.now(),
      name: newDepartmentName.trim(),
      code: code,
      headOfDepartment: newDepartmentHod.trim() || 'Unassigned',
      meetingSchedule: newDepartmentSchedule.trim() || 'To be scheduled',
      description: newDepartmentDescription.trim() || 'Parish department unit.',
      isActive: true
    };

    setDepartments([newDep, ...departments]);
    showNotification(`Department "${newDep.name}" configured successfully!`);
    setNewDepartmentName('');
    setNewDepartmentCode('');
    setNewDepartmentHod('');
    setNewDepartmentSchedule('');
    setNewDepartmentDescription('');
    setShowAddSetupForm(false);

    try {
      await api.post('/Setup/departments', newDep);
    } catch { }
  };

  const handleStartEditDepartment = (dep: DepartmentItem) => {
    setEditingDepartment(dep);
    setEditDepartmentName(dep.name);
    setEditDepartmentCode(dep.code);
    setEditDepartmentHod(dep.headOfDepartment || '');
    setEditDepartmentSchedule(dep.meetingSchedule || '');
    setEditDepartmentDescription(dep.description || '');

    // Parse leadership council if present
    let council: LeadershipCouncilMember[] = [];
    if (dep.leadershipCouncil && Array.isArray(dep.leadershipCouncil)) {
      council = [...dep.leadershipCouncil];
    } else if (dep.leadershipCouncilJson) {
      try {
        council = JSON.parse(dep.leadershipCouncilJson);
      } catch { }
    }
    setEditDepartmentLeadershipCouncil(council);
    setNewExecPersonName('');
    setNewExecRoleTitle('Youth Executive');
    setIsEditDepartmentModalOpen(true);
  };

  const handleAddExecutiveToDepartment = () => {
    if (!newExecPersonName.trim()) {
      showNotification('Please select a member or minister to assign.', 'error');
      return;
    }

    let email = '';
    let phone = '';
    const foundMember = members.find(m => m.fullName === newExecPersonName);
    if (foundMember) {
      email = foundMember.email || '';
      phone = foundMember.whatsappNumber || '';
    } else {
      const foundMinister = ministers.find(m => `${m.title} ${m.fullName}` === newExecPersonName || m.fullName === newExecPersonName);
      if (foundMinister) {
        email = `${foundMinister.fullName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@rccgglorious.org`;
      }
    }

    if (!email) {
      email = `${newExecPersonName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@rccgglorious.org`;
    }

    const newExec: LeadershipCouncilMember = {
      id: Date.now().toString(),
      name: newExecPersonName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      roleTitle: newExecRoleTitle.trim() || 'Youth Executive'
    };

    setEditDepartmentLeadershipCouncil(prev => [...prev.filter(e => e.name !== newExec.name), newExec]);
    showNotification(`Assigned "${newExec.name}" as ${newExec.roleTitle}!`);
    setNewExecPersonName('');
  };

  const handleRemoveExecutiveFromDepartment = (execId: string) => {
    setEditDepartmentLeadershipCouncil(prev => prev.filter(e => e.id !== execId));
  };

  const handleUpdateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDepartment) return;
    if (!editDepartmentName.trim()) {
      showNotification('Department name is required.', 'error');
      return;
    }

    const updatedCode = editDepartmentCode.trim() || editDepartmentName.trim().slice(0, 3).toUpperCase() + '-01';
    const councilJson = JSON.stringify(editDepartmentLeadershipCouncil);
    const updatedItem: DepartmentItem = {
      ...editingDepartment,
      name: editDepartmentName.trim(),
      code: updatedCode,
      headOfDepartment: editDepartmentHod.trim() || 'Unassigned',
      meetingSchedule: editDepartmentSchedule.trim() || 'To be scheduled',
      description: editDepartmentDescription.trim() || 'Parish department unit.',
      leadershipCouncil: editDepartmentLeadershipCouncil,
      leadershipCouncilJson: councilJson
    };

    setDepartments((prev) =>
      prev.map((item) => (item.id === editingDepartment.id ? updatedItem : item))
    );

    showNotification(`Department "${updatedItem.name}" updated successfully!`);
    setIsEditDepartmentModalOpen(false);
    setEditingDepartment(null);

    try {
      await api.put(`/Setup/departments/${editingDepartment.id}`, {
        name: updatedItem.name,
        code: updatedItem.code,
        headOfDepartment: updatedItem.headOfDepartment,
        meetingSchedule: updatedItem.meetingSchedule,
        description: updatedItem.description,
        isActive: updatedItem.isActive,
        leadershipCouncilJson: councilJson
      });
    } catch { }
  };

  const handleDeleteDepartment = async (id: string, name: string) => {
    askConfirmation({
      title: 'Delete Department',
      message: `Are you sure you want to delete the department "${name}"?`,
      confirmText: 'Yes, Delete',
      type: 'danger',
      onConfirm: async () => {
        setDepartments((prev) => prev.filter((item) => item.id !== id));
        showNotification(`Department "${name}" deleted successfully.`);

        try {
          await api.delete(`/Setup/departments/${id}`);
        } catch { }
      }
    });
  };

  // --- Dynamic Service Report Form State ---
  const [serviceCategory, setServiceCategory] = useState<'Midweek' | 'Sunday'>('Sunday');
  const [serviceTypeName, setServiceTypeName] = useState('Sunday 1st Service');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [menCount, setMenCount] = useState<number>(100);
  const [womenCount, setWomenCount] = useState<number>(120);
  const [childrenCount, setChildrenCount] = useState<number>(60);
  const [firstTimers, setFirstTimers] = useState<number>(10);
  const [newConverts, setNewConverts] = useState<number>(3);

  // Midweek Specific
  const [selectedPreacher, setSelectedPreacher] = useState('Pastor Oluwaseun Adeleke');
  const [midweekOffering, setMidweekOffering] = useState<number>(45000);

  // Sunday Line Items Breakdown
  const [sundayOfferings, setSundayOfferings] = useState<OfferingItem[]>([]);

  // Service Expenses & Deductions State
  const [serviceExpenses, setServiceExpenses] = useState<ExpenseItem[]>([]);

  const handleAddExpenseItem = () => {
    setServiceExpenses([
      ...serviceExpenses,
      { id: 'exp_' + Date.now(), category: 'Fuel / Generator', description: '', amount: 0 }
    ]);
  };

  const handleUpdateExpenseItem = (id: string, field: keyof ExpenseItem, value: any) => {
    setServiceExpenses(
      serviceExpenses.map((exp) => (exp.id === id ? { ...exp, [field]: value } : exp))
    );
  };

  const handleRemoveExpenseItem = (id: string) => {
    setServiceExpenses(serviceExpenses.filter((exp) => exp.id !== id));
  };

  const totalCalculatedAttendance = Number(menCount || 0) + Number(womenCount || 0) + Number(childrenCount || 0);
  const totalCalculatedGrossOffering = serviceCategory === 'Midweek'
    ? Number(midweekOffering || 0)
    : sundayOfferings.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalCalculatedExpenses = serviceExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalCalculatedNetOffering = Math.max(0, totalCalculatedGrossOffering - totalCalculatedExpenses);
  const totalCalculatedOffering = totalCalculatedGrossOffering;

  const calculateDenominationTotal = (denom?: DenominationBreakdown): number => {
    if (!denom) return 0;
    return (
      (Number(denom.n1000) || 0) * 1000 +
      (Number(denom.n500) || 0) * 500 +
      (Number(denom.n200) || 0) * 200 +
      (Number(denom.n100) || 0) * 100 +
      (Number(denom.n50) || 0) * 50
    );
  };

  const handleSundayOfferingChange = (index: number, val: number) => {
    const updated = [...sundayOfferings];
    updated[index].amount = val;
    setSundayOfferings(updated);
  };

  const handleToggleOfferingBreakdown = (index: number) => {
    const updated = [...sundayOfferings];
    updated[index].isBreakdownOpen = !updated[index].isBreakdownOpen;
    setSundayOfferings(updated);
  };

  const handleDenominationChange = (
    index: number,
    field: keyof DenominationBreakdown,
    val: number
  ) => {
    const updated = [...sundayOfferings];
    const item = updated[index];
    const currentDenom = item.denominations || {};
    const updatedDenom = { ...currentDenom, [field]: val >= 0 ? val : 0 };
    item.denominations = updatedDenom;

    const newDenomTotal = calculateDenominationTotal(updatedDenom);
    if (newDenomTotal > 0) {
      item.amount = newDenomTotal;
    }
    setSundayOfferings(updated);
  };

  const handleServiceReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation Checks
    if (serviceCategory === 'Midweek' && !selectedPreacher) {
      showNotification('Preacher field is required for Midweek Services.', 'error');
      return;
    }

    const newReport: ServiceReport = {
      id: 'r_' + Date.now(),
      serviceTypeName: serviceTypeName,
      category: serviceCategory,
      serviceDate: serviceDate,
      menCount: Number(menCount),
      womenCount: Number(womenCount),
      childrenCount: Number(childrenCount),
      totalAttendance: totalCalculatedAttendance,
      firstTimersCount: Number(firstTimers),
      newConvertsCount: Number(newConverts),
      preacherName: serviceCategory === 'Midweek' ? selectedPreacher : undefined,
      totalOffering: totalCalculatedGrossOffering,
      totalExpenses: totalCalculatedExpenses,
      netOffering: totalCalculatedNetOffering,
      offeringsBreakdown: serviceCategory === 'Sunday' ? sundayOfferings : undefined,
      expensesBreakdown: serviceExpenses.length > 0 ? serviceExpenses : undefined
    };

    setReports([newReport, ...reports]);
    showNotification(`Service Report submitted! Gross: ${org.baseCurrency} ${totalCalculatedGrossOffering.toLocaleString()} | Expenses: -${org.baseCurrency} ${totalCalculatedExpenses.toLocaleString()} | Net Remittance: ${org.baseCurrency} ${totalCalculatedNetOffering.toLocaleString()}`);

    // Submit directly to live API database
    try {
      const matchedServiceType = serviceTypes.find(st => st.name === serviceTypeName);
      const matchedMinister = ministers.find(m => m.fullName === selectedPreacher);

      const reportPayload = {
        serviceTypeId: matchedServiceType?.id && !matchedServiceType.id.startsWith('st_') ? matchedServiceType.id : '00000000-0000-0000-0000-000000000000',
        serviceDate: new Date(serviceDate).toISOString(),
        menCount: Number(menCount) || 0,
        womenCount: Number(womenCount) || 0,
        childrenCount: Number(childrenCount) || 0,
        firstTimersCount: Number(firstTimers) || 0,
        newConvertsCount: Number(newConverts) || 0,
        preacherMinisterId: matchedMinister?.id && !matchedMinister.id.startsWith('m_') ? matchedMinister.id : null,
        singleOfferingAmount: totalCalculatedNetOffering,
        createdByUserId: currentUser?.id && !currentUser.id.startsWith('u-') ? currentUser.id : '00000000-0000-0000-0000-000000000000'
      };

      api.post('/service-reports', reportPayload).then(res => {
        if (res.success) {
          showNotification('Service Report successfully persisted to central database!', 'success');
        }
      }).catch(err => console.warn('Service report background sync:', err));
    } catch (err) {
      console.warn('Report submission fallback:', err);
    }

    setActiveTab('dashboard');
  };

  const handleDownloadPDFReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showNotification('Please allow popups to generate the PDF report.', 'error');
      return;
    }

    const filteredReports = reports.filter((rep) => {
      if (filterStartDate && rep.serviceDate < filterStartDate) return false;
      if (filterEndDate && rep.serviceDate > filterEndDate) return false;
      if (filterServiceTypeName !== 'All' && rep.serviceTypeName !== filterServiceTypeName) return false;
      return true;
    });

    const totalFilteredAttendance = filteredReports.reduce((sum, r) => sum + r.totalAttendance, 0);
    const totalFilteredMen = filteredReports.reduce((sum, r) => sum + r.menCount, 0);
    const totalFilteredWomen = filteredReports.reduce((sum, r) => sum + r.womenCount, 0);
    const totalFilteredChildren = filteredReports.reduce((sum, r) => sum + r.childrenCount, 0);
    const totalFilteredFirstTimers = filteredReports.reduce((sum, r) => sum + r.firstTimersCount, 0);
    const totalFilteredSoulsWon = filteredReports.reduce((sum, r) => sum + r.newConvertsCount, 0);
    const totalFilteredGrossOffering = filteredReports.reduce((sum, r) => sum + r.totalOffering, 0);
    const totalFilteredExpenses = filteredReports.reduce((sum, r) => sum + (r.totalExpenses || 0), 0);
    const totalFilteredNetOffering = filteredReports.reduce((sum, r) => sum + (r.netOffering ?? r.totalOffering), 0);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Parish Service Report (${filterStartDate} to ${filterEndDate}) - ${org.parishName}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
            body { font-family: 'Inter', sans-serif; color: #0f172a; margin: 0; padding: 25px; background: #fff; }
            .header { text-align: center; border-bottom: 2px solid #001f3f; padding-bottom: 15px; margin-bottom: 20px; }
            .logo { width: 75px; height: 75px; object-fit: contain; margin-bottom: 8px; }
            .parish-name { font-size: 18px; font-weight: 800; color: #001f3f; text-transform: uppercase; letter-spacing: 1px; }
            .report-title { font-size: 15px; font-weight: 700; color: #dc2626; margin-top: 4px; }
            .meta { font-size: 11px; color: #64748b; margin-top: 6px; }
            
            .metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 25px; }
            .metric-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; text-align: center; }
            .metric-val { font-size: 15px; font-weight: 800; color: #0f172a; margin-top: 3px; }
            .metric-label { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
            
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 10px; }
            th { background-color: #001f3f; color: #ffffff; font-weight: 700; text-align: left; padding: 7px 8px; border: 1px solid #001f3f; text-transform: uppercase; font-size: 9px; }
            td { padding: 7px 8px; border: 1px solid #cbd5e1; }
            tr:nth-child(even) { background-color: #f8fafc; }
            
            .footer-sign { margin-top: 40px; display: flex; justify-content: space-between; padding-top: 25px; border-top: 1px dashed #cbd5e1; }
            .sign-box { text-align: center; width: 180px; }
            .sign-line { border-top: 1px solid #0f172a; margin-top: 35px; margin-bottom: 4px; }
            .sign-label { font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; }
            
            @media print {
              body { padding: 0; }
              @page { size: A4 landscape; margin: 12mm; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <img src="${org.logoUrl}" class="logo" />
            <div class="parish-name">${org.parishName}</div>
            <div class="report-title">
              Parish Service ${filterReportType === 'All' ? 'Attendance & Financial' : filterReportType} Summary Report
            </div>
            <div class="meta">
              Date Range: <strong>${filterStartDate}</strong> to <strong>${filterEndDate}</strong> | 
              Service Scope: <strong>${filterServiceTypeName}</strong> | 
              Report Category: <strong>${filterReportType}</strong> | 
              Generated On: ${new Date().toLocaleString()}
            </div>
          </div>

          <div class="metrics-grid">
            <div class="metric-card">
              <div class="metric-label">Services Logged</div>
              <div class="metric-val">${filteredReports.length} Services</div>
            </div>
            ${filterReportType !== 'Financial' ? `
              <div class="metric-card">
                <div class="metric-label">Total Attendance</div>
                <div class="metric-val">${totalFilteredAttendance.toLocaleString()}</div>
                <div style="font-size:9px; color:#475569; margin-top:2px;">M: ${totalFilteredMen} | W: ${totalFilteredWomen} | C: ${totalFilteredChildren}</div>
              </div>
              <div class="metric-card">
                <div class="metric-label">First Timers & Converts</div>
                <div class="metric-val">${totalFilteredFirstTimers} / ${totalFilteredSoulsWon}</div>
                <div style="font-size:9px; color:#16a34a; margin-top:2px;">${totalFilteredSoulsWon} Souls Won</div>
              </div>
            ` : ''}
            ${filterReportType !== 'Demographics' ? `
              <div class="metric-card" style="border-color:#bbf7d0; background:#f0fdf4;">
                <div class="metric-label" style="color:#15803d;">Gross Offering</div>
                <div class="metric-val" style="color:#166534;">${org.baseCurrency} ${totalFilteredGrossOffering.toLocaleString()}</div>
              </div>
              <div class="metric-card" style="border-color:#fecdd3; background:#fff1f2;">
                <div class="metric-label" style="color:#be123c;">Total Expenses Deducted</div>
                <div class="metric-val" style="color:#9f1239;">- ${org.baseCurrency} ${totalFilteredExpenses.toLocaleString()}</div>
              </div>
              <div class="metric-card" style="border-color:#fde68a; background:#fffbeb;">
                <div class="metric-label" style="color:#b45309;">Net Remittance Total</div>
                <div class="metric-val" style="color:#92400e;">${org.baseCurrency} ${totalFilteredNetOffering.toLocaleString()}</div>
              </div>
            ` : ''}
          </div>

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Service Name</th>
                <th>Category</th>
                ${filterReportType !== 'Financial' ? `
                  <th>Men</th>
                  <th>Women</th>
                  <th>Children</th>
                  <th>Total Attendance</th>
                  <th>1st Timers</th>
                  <th>Souls Won</th>
                ` : ''}
                ${filterReportType !== 'Demographics' ? `
                  <th>Gross Offering (${org.baseCurrency})</th>
                  <th>Deducted Expenses (${org.baseCurrency})</th>
                  <th>Net Remittance (${org.baseCurrency})</th>
                ` : ''}
                <th>Preacher / Minister</th>
              </tr>
            </thead>
            <tbody>
              ${filteredReports.length === 0 ? `
                <tr><td colspan="14" style="text-align:center; padding:20px; color:#94a3b8;">No service reports match the selected filters.</td></tr>
              ` : filteredReports.map((r, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td><strong>${r.serviceDate}</strong></td>
                  <td>${r.serviceTypeName}</td>
                  <td><span style="padding:2px 6px; border-radius:4px; font-size:10px; font-weight:bold; background:${r.category === 'Sunday' ? '#eff6ff; color:#1e40af' : '#f0fdf4; color:#166534'}">${r.category}</span></td>
                  ${filterReportType !== 'Financial' ? `
                    <td>${r.menCount}</td>
                    <td>${r.womenCount}</td>
                    <td>${r.childrenCount}</td>
                    <td><strong>${r.totalAttendance}</strong></td>
                    <td>${r.firstTimersCount}</td>
                    <td style="color:#dc2626; font-weight:bold;">${r.newConvertsCount}</td>
                  ` : ''}
                  ${filterReportType !== 'Demographics' ? `
                    <td style="font-weight:bold; color:#166534;">${org.baseCurrency} ${r.totalOffering.toLocaleString()}</td>
                    <td style="color:#be123c;">- ${org.baseCurrency} ${(r.totalExpenses || 0).toLocaleString()}</td>
                    <td style="font-weight:bold; color:#b45309;">${org.baseCurrency} ${(r.netOffering ?? r.totalOffering).toLocaleString()}</td>
                  ` : ''}
                  <td>${r.preacherName || 'Parish Pastorate'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="footer-sign">
            <div class="sign-box">
              <div class="sign-line"></div>
              <div class="sign-label">Prepared By (Admin / Secretary)</div>
            </div>
            <div class="sign-box">
              <div class="sign-line"></div>
              <div class="sign-label">Authorized Pastor / Minister</div>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // --- Onboarding User Form State ---
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserRole, setNewUserRole] = useState('UsheringDepartment');
  const [createdTempCredentials, setCreatedTempCredentials] = useState<{ email: string; tempPass: string } | null>(null);

  const handleOnboardUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail) {
      showNotification('Please fill in required user details.', 'error');
      return;
    }

    const tempPassword = 'Temp' + Math.random().toString(36).slice(-8) + '!';
    const newUser: User = {
      id: 'u_' + Date.now(),
      fullName: newUserName,
      email: newUserEmail,
      phone: newUserPhone,
      role: newUserRole,
      mustChangePassword: true,
      isActive: true
    };

    setUsers([newUser, ...users]);
    setCreatedTempCredentials({ email: newUserEmail, tempPass: tempPassword });
    showNotification(`User created! Onboarding email dispatched with temp password.`);

    setNewUserName('');
    setNewUserEmail('');
    setNewUserPhone('');
  };

  // --- Fellowship & Outreach Sub-tab State ---
  const [fellowshipSubTab, setFellowshipSubTab] = useState<'house-fellowship' | 'outreach'>('house-fellowship');

  // House Fellowship Form & Reports State
  const [fellowshipCenter, setFellowshipCenter] = useState('Grace Center - Victoria Island');
  const [fellowshipMen, setFellowshipMen] = useState<number>(8);
  const [fellowshipWomen, setFellowshipWomen] = useState<number>(12);
  const [fellowshipChildren, setFellowshipChildren] = useState<number>(5);
  const [fellowshipOffering, setFellowshipOffering] = useState<number>(25000);
  const [fellowshipTopic, setFellowshipTopic] = useState('Living a Life of Holiness');

  const [houseFellowshipReports, setHouseFellowshipReports] = useState<HouseFellowshipReportItem[]>([]);

  // Outreach Form & Reports State
  const [outreachLocation, setOutreachLocation] = useState('Market Square Outreach');
  const [outreachMen, setOutreachMen] = useState<number>(25);
  const [outreachWomen, setOutreachWomen] = useState<number>(30);
  const [outreachChildren, setOutreachChildren] = useState<number>(15);
  const [outreachSouls, setOutreachSouls] = useState<number>(14);

  const [outreachReports, setOutreachReports] = useState<OutreachReportItem[]>([]);

  const handleHouseFellowshipSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fellowshipCenter.trim()) {
      showNotification('Center location name is required.', 'error');
      return;
    }

    const totalAtt = Number(fellowshipMen || 0) + Number(fellowshipWomen || 0) + Number(fellowshipChildren || 0);

    const newReport: HouseFellowshipReportItem = {
      id: 'hfr_' + Date.now(),
      centerName: fellowshipCenter.trim(),
      reportDate: new Date().toISOString().split('T')[0],
      menCount: Number(fellowshipMen || 0),
      womenCount: Number(fellowshipWomen || 0),
      childrenCount: Number(fellowshipChildren || 0),
      totalAttendance: totalAtt,
      offeringAmount: Number(fellowshipOffering || 0),
      studyTopic: fellowshipTopic.trim() || 'Holiness & Grace',
      leaderName: 'Brother Samuel'
    };

    setHouseFellowshipReports([newReport, ...houseFellowshipReports]);
    showNotification(`House Fellowship report for "${newReport.centerName}" submitted successfully!`);
  };

  const handleOutreachSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outreachLocation.trim()) {
      showNotification('Outreach location is required.', 'error');
      return;
    }

    const totalR = Number(outreachMen || 0) + Number(outreachWomen || 0) + Number(outreachChildren || 0);

    const newReport: OutreachReportItem = {
      id: 'out_' + Date.now(),
      locationName: outreachLocation.trim(),
      reportDate: new Date().toISOString().split('T')[0],
      menReached: Number(outreachMen || 0),
      womenReached: Number(outreachWomen || 0),
      childrenReached: Number(outreachChildren || 0),
      totalReached: totalR,
      soulsWonCount: Number(outreachSouls || 0),
      leaderName: 'Evangelism Team'
    };

    setOutreachReports([newReport, ...outreachReports]);
    showNotification(`Outreach report for "${newReport.locationName}" (${newReport.soulsWonCount} souls won) submitted successfully!`);
  };

  // Current Authenticated User Session
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useQuery({
    queryKey: ['organization'],
    enabled: !!currentUser,
    queryFn: async () => {
      const res = await api.get<OrganizationSetting>('/Setup/organization');
      if (res.success && res.data) {
        setOrg(prev => ({ ...prev, ...res.data }));
      }
      return res.data;
    },
  });

  useQuery({
    queryKey: ['service-reports', activeTab],
    enabled: !!currentUser && (activeTab === 'dashboard' || activeTab === 'service-report'),
    queryFn: async () => {
      const res = await api.get<ServiceReport[]>('/service-reports');
      if (res.success && Array.isArray(res.data)) {
        setReports(res.data);
      }
      return res.data ?? [];
    },
  });

  useQuery({
    queryKey: ['members', activeTab, membershipSubTab],
    enabled: !!currentUser && (activeTab === 'membership' || activeTab === 'users' || activeTab === 'dashboard'),
    queryFn: async () => {
      const res = await api.get<Member[]>('/Members');
      if (res.success && Array.isArray(res.data)) {
        setMembers(res.data);
      }
      return res.data ?? [];
    },
  });

  useQuery({
    queryKey: ['departments', activeTab, showPublicMemberForm],
    enabled: showPublicMemberForm || (!!currentUser && (activeTab === 'departments' || activeTab === 'membership' || activeTab === 'users' || activeTab === 'setup')),
    queryFn: async () => {
      const res = await api.get<DepartmentItem[]>('/Setup/departments');
      if (res.success && Array.isArray(res.data)) {
        setDepartments(res.data);
      }
      return res.data ?? [];
    },
  });

  useQuery({
    queryKey: ['service-types', activeTab],
    enabled: !!currentUser && (activeTab === 'setup' || activeTab === 'service-report' || activeTab === 'dashboard'),
    queryFn: async () => {
      const res = await api.get<ServiceTypeItem[]>('/Setup/service-types');
      if (res.success && Array.isArray(res.data)) {
        setServiceTypes(res.data);
      }
      return res.data ?? [];
    },
  });

  useQuery({
    queryKey: ['offering-categories', activeTab],
    enabled: !!currentUser && (activeTab === 'setup' || activeTab === 'service-report'),
    queryFn: async () => {
      const res = await api.get<OfferingCategoryItem[]>('/Setup/offering-categories');
      if (res.success && Array.isArray(res.data)) {
        setOfferingCategories(res.data);
      }
      return res.data ?? [];
    },
  });

  useQuery({
    queryKey: ['ministers', activeTab],
    enabled: !!currentUser && (activeTab === 'users' || activeTab === 'setup'),
    queryFn: async () => {
      const res = await api.get<Minister[]>('/Setup/ministers');
      if (res.success && Array.isArray(res.data)) {
        setMinisters(res.data);
      }
      return res.data ?? [];
    },
  });

  useQuery({
    queryKey: ['rosters', activeTab],
    enabled: !!currentUser && (activeTab === 'users' || activeTab === 'departments'),
    queryFn: async () => {
      const res = await api.get<any[]>('/Rosters');
      if (res.success && Array.isArray(res.data)) {
        setRosters(res.data);
      }
      return res.data ?? [];
    },
  });

  useQuery({
    queryKey: ['users', activeTab],
    enabled: !!currentUser && activeTab === 'users',
    queryFn: async () => {
      const res = await api.get<User[]>('/users');
      if (res.success && Array.isArray(res.data)) {
        setUsers(res.data);
      }
      return res.data ?? [];
    },
  });
  const [ssoLoadingMessage, setSsoLoadingMessage] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const hasToken = window.location.hash.includes('id_token') ||
        window.location.search.includes('id_token') ||
        window.location.pathname.includes('/auth/callback');
      return hasToken ? 'Verifying secure Single Sign-On credentials with parish server...' : null;
    }
    return null;
  });

  // Hydrate user session from localStorage on initial load & handle SSO redirect callbacks
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('cms_auth_user');
      const savedToken = localStorage.getItem('cms_auth_token');
      if (savedUser && savedToken) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch (err) {
      console.warn('[Session] Failed to hydrate user session:', err);
    }

    // Process SSO OIDC Callback (Google / Microsoft Entra ID)
    processSsoCallback()
      .then((result) => {
        setSsoLoadingMessage(null);
        if (result.isCallback) {
          if (result.success && result.user) {
            setCurrentUser(result.user as any);
            setViewMode('portal');
            setShowDraftLogin(false);
            showNotification(`Welcome, ${result.user.fullName}! Signed in successfully via Single Sign-On.`);
          } else if (result.error) {
            setViewMode('portal');
            setShowDraftLogin(true);
            showNotification(result.error, 'error');
          }
        }
      })
      .catch((err) => {
        setSsoLoadingMessage(null);
        console.warn('[SSO Callback] Error processing callback:', err);
      });

    const handleUnauthorized = () => {
      clearAuthSession();
      setCurrentUser(null);
      showNotification('Session expired or unauthorized. Please sign in again.', 'error');
    };
    window.addEventListener('cms:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('cms:unauthorized', handleUnauthorized);
  }, []);

  // Live API Connection Monitor
  const [apiOnline, setApiOnline] = useState<boolean>(true);

  useEffect(() => {
    api.checkHealth().then(res => setApiOnline(res.online));
    const interval = setInterval(() => {
      api.checkHealth().then(res => setApiOnline(res.online));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeTab === 'membership' && userSubTab !== 'portal-users') {
      setUserSubTab('portal-users');
    }
    if (activeTab === 'departments' && departmentSubTab !== 'departments-list' && departmentSubTab !== 'assign-hod' && departmentSubTab !== 'department-report') {
      setDepartmentSubTab('departments-list');
    }
    if (currentUser?.role === 'HOD') {
      const dept = getHodDepartment(currentUser);
      if (activeTab === 'service-report' && dept !== 'Ushering & Protocol') {
        setActiveTab('users');
      }
      if (activeTab === 'fellowship' && dept !== 'Follow-up & Welfare' && dept !== 'Evangelism & Outreach') {
        setActiveTab('users');
      }
      if (activeTab === 'setup') {
        setActiveTab('users');
      }
    }
  }, [currentUser, activeTab, userSubTab, setupSubTab]);

  // Sidebar Layout State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Standalone Public House Fellowship Report Form (when share link ?report=fellowship is opened or previewed)
  if (showPublicFellowshipForm) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 py-8 animate-fadeIn">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden my-auto">
          {/* Header Banner */}
          <div className="bg-gradient-to-b from-slate-950 via-rccg-navy to-purple-950 text-white p-6 sm:p-8 relative text-center flex flex-col items-center">
            <button
              type="button"
              onClick={handleClosePublicFellowshipForm}
              className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 p-2 rounded-full text-slate-200 hover:text-white transition cursor-pointer"
              title="Return to Main Website"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Centralized & Bigger Logo */}
            <div className="mb-3">
              <div className="bg-white rounded-2xl p-2 inline-block shadow-lg mx-auto"><img src={org.logoUrl || '/glorious_church_logo.png'} onError={(e) => { e.currentTarget.src = '/glorious_church_logo.png'; }} alt="RCCG Logo" className="w-20 h-20 object-contain mx-auto" /></div>
            </div>

            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400 mb-2.5 block">
              {org.parishName}
            </span>

            <h2 className="text-base sm:text-lg font-extrabold leading-snug max-w-lg mx-auto text-white">
              RCCG House Fellowship Weekly Entry
            </h2>

            <p className="text-xs text-blue-100 italic mt-3 pt-3 border-t border-white/20 max-w-md mx-auto">
              Acts 2:46 — "And continuing daily with one accord in the temple, and breaking bread from house to house, they ate their food with gladness and simplicity of heart..."
            </p>
          </div>

          {/* Form Body or Success State */}
          {publicFellowshipSuccess ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">House Fellowship Report Logged!</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Glory to God! The weekly report for your House Fellowship center has been successfully submitted and captured in the parish database.
              </p>
              <div className="pt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPublicFellowshipSuccess(false);
                    setPubFellowshipCenter('');
                    setPubFellowshipLeader('');
                    setPubFellowshipTopic('');
                    setPubFellowshipMen(0);
                    setPubFellowshipWomen(0);
                    setPubFellowshipChildren(0);
                    setPubFellowshipOffering(0);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Submit Another Center Report
                </button>

                <button
                  type="button"
                  onClick={handleClosePublicFellowshipForm}
                  className="px-5 py-2.5 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold shadow cursor-pointer"
                >
                  Continue to Website
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pubFellowshipCenter.trim()) {
                  showNotification('Please enter Center / Location Name.', 'error');
                  return;
                }
                const totalAtt = Number(pubFellowshipMen || 0) + Number(pubFellowshipWomen || 0) + Number(pubFellowshipChildren || 0);
                const newReport: HouseFellowshipReportItem = {
                  id: 'hfr_' + Date.now(),
                  centerName: pubFellowshipCenter.trim(),
                  reportDate: new Date().toISOString().split('T')[0],
                  menCount: Number(pubFellowshipMen || 0),
                  womenCount: Number(pubFellowshipWomen || 0),
                  childrenCount: Number(pubFellowshipChildren || 0),
                  totalAttendance: totalAtt,
                  offeringAmount: Number(pubFellowshipOffering || 0),
                  studyTopic: pubFellowshipTopic.trim() || 'Living a Life of Holiness',
                  leaderName: pubFellowshipLeader.trim() || 'Center Leader'
                };
                setHouseFellowshipReports(prev => [newReport, ...prev]);
                setPublicFellowshipSuccess(true);
              }}
              className="p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Center / Location Name *</label>
                  <input
                    type="text"
                    required
                    value={pubFellowshipCenter}
                    onChange={(e) => setPubFellowshipCenter(e.target.value)}
                    placeholder="e.g. Grace Center - Victoria Island"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Center Leader Name</label>
                  <input
                    type="text"
                    value={pubFellowshipLeader}
                    onChange={(e) => setPubFellowshipLeader(e.target.value)}
                    placeholder="e.g. Brother Samuel / Deaconess Mary"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Study Topic / Manual Title</label>
                <input
                  type="text"
                  value={pubFellowshipTopic}
                  onChange={(e) => setPubFellowshipTopic(e.target.value)}
                  placeholder="e.g. Living a Life of Holiness"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                />
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">Attendance Breakdown</span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Men Count</label>
                    <input
                      type="number"
                      min="0"
                      value={pubFellowshipMen}
                      onChange={(e) => setPubFellowshipMen(parseInt(e.target.value) || 0)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Women Count</label>
                    <input
                      type="number"
                      min="0"
                      value={pubFellowshipWomen}
                      onChange={(e) => setPubFellowshipWomen(parseInt(e.target.value) || 0)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Children Count</label>
                    <input
                      type="number"
                      min="0"
                      value={pubFellowshipChildren}
                      onChange={(e) => setPubFellowshipChildren(parseInt(e.target.value) || 0)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-between items-center text-xs font-bold text-slate-700 border-t border-slate-200">
                  <span>Calculated Total Attendance:</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-rccg-blue font-bold">
                    {Number(pubFellowshipMen || 0) + Number(pubFellowshipWomen || 0) + Number(pubFellowshipChildren || 0)} Members
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Offering Amount ({org.baseCurrency})</label>
                <input
                  type="number"
                  min="0"
                  value={pubFellowshipOffering}
                  onChange={(e) => setPubFellowshipOffering(parseFloat(e.target.value) || 0)}
                  placeholder="e.g. 25000"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-emerald-700"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold uppercase tracking-wider rounded-2xl shadow-lg transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span>Submit House Fellowship Weekly Report</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Standalone Public Church on the Street Outreach Form (when share link ?report=outreach is opened or previewed)
  if (showPublicOutreachForm) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 py-8 animate-fadeIn">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden my-auto">
          {/* Header Banner */}
          <div className="bg-gradient-to-b from-slate-950 via-rccg-navy to-red-950 text-white p-6 sm:p-8 relative text-center flex flex-col items-center">
            <button
              type="button"
              onClick={handleClosePublicOutreachForm}
              className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 p-2 rounded-full text-slate-200 hover:text-white transition cursor-pointer"
              title="Return to Main Website"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Centralized & Bigger Logo */}
            <div className="mb-3">
              <div className="bg-white rounded-2xl p-2 inline-block shadow-lg mx-auto"><img src={org.logoUrl || '/glorious_church_logo.png'} onError={(e) => { e.currentTarget.src = '/glorious_church_logo.png'; }} alt="RCCG Logo" className="w-20 h-20 object-contain mx-auto" /></div>
            </div>

            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400 mb-2.5 block">
              {org.parishName}
            </span>

            <h2 className="text-base sm:text-lg font-extrabold leading-snug max-w-lg mx-auto text-white">
              Church on the Street (Outreach & Evangelism Log)
            </h2>

            <p className="text-xs text-red-100 italic mt-3 pt-3 border-t border-white/20 max-w-md mx-auto">
              Mark 16:15 — "And He said to them, Go into all the world and preach the gospel to every creature."
            </p>
          </div>

          {/* Form Body or Success State */}
          {publicOutreachSuccess ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Outreach Log Submitted!</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Glory to God! The outreach log for your street evangelism location has been successfully recorded into the parish database.
              </p>
              <div className="pt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPublicOutreachSuccess(false);
                    setPubOutreachLocation('');
                    setPubOutreachLeader('');
                    setPubOutreachMen(0);
                    setPubOutreachWomen(0);
                    setPubOutreachChildren(0);
                    setPubOutreachSouls(0);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Submit Another Location
                </button>

                <button
                  type="button"
                  onClick={handleClosePublicOutreachForm}
                  className="px-5 py-2.5 rounded-xl bg-rccg-red hover:bg-red-800 text-white text-xs font-bold shadow cursor-pointer"
                >
                  Continue to Website
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!pubOutreachLocation.trim()) {
                  showNotification('Please enter Outreach Street / Location.', 'error');
                  return;
                }
                const totalR = Number(pubOutreachMen || 0) + Number(pubOutreachWomen || 0) + Number(pubOutreachChildren || 0);
                const newReport: OutreachReportItem = {
                  id: 'out_' + Date.now(),
                  locationName: pubOutreachLocation.trim(),
                  reportDate: new Date().toISOString().split('T')[0],
                  menReached: Number(pubOutreachMen || 0),
                  womenReached: Number(pubOutreachWomen || 0),
                  childrenReached: Number(pubOutreachChildren || 0),
                  totalReached: totalR,
                  soulsWonCount: Number(pubOutreachSouls || 0),
                  leaderName: pubOutreachLeader.trim() || 'Evangelism Leader'
                };
                setOutreachReports(prev => [newReport, ...prev]);
                setPublicOutreachSuccess(true);
              }}
              className="p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Outreach Street / Location *</label>
                  <input
                    type="text"
                    required
                    value={pubOutreachLocation}
                    onChange={(e) => setPubOutreachLocation(e.target.value)}
                    placeholder="e.g. Market Square Outreach"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Evangelism Leader Name</label>
                  <input
                    type="text"
                    value={pubOutreachLeader}
                    onChange={(e) => setPubOutreachLeader(e.target.value)}
                    placeholder="e.g. Minister David Okafor"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">People Reached Breakdown</span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Men Reached</label>
                    <input
                      type="number"
                      value={pubOutreachMen}
                      onChange={(e) => setPubOutreachMen(parseInt(e.target.value) || 0)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Women Reached</label>
                    <input
                      type="number"
                      value={pubOutreachWomen}
                      onChange={(e) => setPubOutreachWomen(parseInt(e.target.value) || 0)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Children Reached</label>
                    <input
                      type="number"
                      value={pubOutreachChildren}
                      onChange={(e) => setPubOutreachChildren(parseInt(e.target.value) || 0)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-center"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-600">Calculated Total Reached:</span>
                  <span className="font-extrabold text-slate-900 bg-white px-3 py-1 rounded-lg border border-slate-200">
                    {Number(pubOutreachMen || 0) + Number(pubOutreachWomen || 0) + Number(pubOutreachChildren || 0)} People
                  </span>
                </div>
              </div>

              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl">
                <label className="block text-xs font-bold text-red-900 mb-1">
                  Souls Won (Converts) *
                </label>
                <input
                  type="number"
                  required
                  value={pubOutreachSouls}
                  onChange={(e) => setPubOutreachSouls(parseInt(e.target.value) || 0)}
                  placeholder="Number of converts"
                  className="w-full bg-white border border-red-300 rounded-xl px-3.5 py-2.5 text-sm font-extrabold text-rccg-red focus:ring-2 focus:ring-rccg-red"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 bg-rccg-red hover:bg-red-800 text-white rounded-xl text-xs font-extrabold shadow-lg hover:shadow-xl transition cursor-pointer flex items-center justify-center space-x-2"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Submit Outreach Report</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Standalone Public Member Registration Form (when share link ?register=member is opened or previewed)
  if (showPublicMemberForm) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 py-8 animate-fadeIn">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden my-auto">
          {/* Header Banner */}
          <div className="bg-gradient-to-b from-slate-950 via-rccg-navy to-purple-950 text-white p-6 sm:p-8 relative text-center flex flex-col items-center">
            <button
              type="button"
              onClick={handleClosePublicMemberForm}
              className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 p-2 rounded-full text-slate-200 hover:text-white transition cursor-pointer"
              title="Return to Main Website"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Centralized & Bigger Logo (No white background patch) */}
            <div className="mb-3">
              <div className="bg-white rounded-2xl p-2 inline-block shadow-lg mx-auto"><img src={org.logoUrl || '/glorious_church_logo.png'} onError={(e) => { e.currentTarget.src = '/glorious_church_logo.png'; }} alt="RCCG Logo" className="w-20 h-20 object-contain mx-auto" /></div>
            </div>

            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400 mb-2.5 block">
              {org.parishName}
            </span>

            <h2 className="text-base sm:text-lg font-extrabold leading-snug max-w-lg mx-auto text-white">
              "I love this family of God, Lets get to Know and Celebrate with You as a Member of Glorious Family"
            </h2>

            <p className="text-xs text-blue-100 italic mt-3 pt-3 border-t border-white/20 max-w-md mx-auto">
              1 John 4:7-8 — "Beloved, let us love one another, for love is of God; and everyone who loves is born of God and knows God."
            </p>
          </div>

          {/* Form Body or Success State */}
          {publicFormSuccess ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Welcome to the Glorious Family!</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Thank you for submitting your details. You are now registered in our parish directory. We look forward to celebrating and growing together in Christ!
              </p>
              <div className="pt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPublicFormSuccess(false);
                    setRegSurname('');
                    setRegFirstname('');
                    setRegOtherName('');
                    setRegWhatsapp('');
                    setRegEmail('');
                    setRegAddress('');
                    setRegDobDay(1);
                    setRegDobMonth('January');
                    setRegGender('Male');
                    setRegMaritalStatus('Single');
                    setRegDepartment('');
                    setRegProfileImageUrl(null);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Register Another Member
                </button>

                <button
                  type="button"
                  onClick={handleClosePublicMemberForm}
                  className="px-5 py-2.5 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold shadow cursor-pointer"
                >
                  Continue to Website
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!regSurname || !regFirstname || !regWhatsapp) {
                  showNotification('Please fill in Surname, Firstname, and Whatsapp Number.', 'error');
                  return;
                }
                const newMember: Member = {
                  id: 'mem_' + Date.now(),
                  surname: regSurname,
                  firstname: regFirstname,
                  fullName: `${regSurname} ${regFirstname}`,
                  whatsappNumber: regWhatsapp,
                  email: regEmail || 'N/A',
                  homeAddress: regAddress || 'N/A',
                  dobDay: regDobDay,
                  dobMonth: regDobMonth,
                  gender: regGender,
                  maritalStatus: regMaritalStatus,
                  profileImageUrl: regProfileImageUrl,
                  membershipStatus: 'Full Member',
                  assignedDepartment: regDepartment || null,
                  role: 'Member',
                  dateJoined: new Date().toISOString().split('T')[0]
                };
                try {
                  const res = await api.post<Member>('/Members', {
                    fullName: newMember.fullName,
                    email: regEmail || `${regFirstname.toLowerCase()}.${regSurname.toLowerCase()}@member.rccgglorious.org`,
                    phone: regWhatsapp,
                    surname: regSurname,
                    firstname: regFirstname,
                    otherName: regOtherName || null,
                    homeAddress: regAddress || 'N/A',
                    dobDay: regDobDay,
                    dobMonth: regDobMonth,
                    gender: regGender,
                    maritalStatus: regMaritalStatus,
                    profileImageUrl: regProfileImageUrl,
                    assignedDepartment: regDepartment || null,
                    membershipStatus: 'Full Member',
                    role: 'Member'
                  });
                  if (res.success) {
                    setMembers(prev => [res.data || newMember, ...prev]);
                    setPublicFormSuccess(true);
                  } else {
                    showNotification(res.message || 'Failed to submit member profile.', 'error');
                  }
                } catch {
                  showNotification('Failed to submit member profile.', 'error');
                }
              }}
              className="p-6 sm:p-8 space-y-5"
            >
              {/* PROFILE PHOTO UPLOAD */}
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-rccg-blue/30 overflow-hidden flex items-center justify-center shadow-inner">
                    {regProfileImageUrl ? (
                      <img src={regProfileImageUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-10 h-10 text-slate-400" />
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 bg-rccg-blue text-white p-2 rounded-full shadow hover:bg-rccg-navy transition cursor-pointer">
                    <Camera className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setRegProfileImageUrl(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                <span className="text-[11px] font-bold text-slate-500">Upload Profile Photo (Optional)</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Surname *</label>
                  <input
                    type="text"
                    required
                    value={regSurname}
                    onChange={(e) => setRegSurname(e.target.value)}
                    placeholder="e.g. Okon"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Firstname *</label>
                  <input
                    type="text"
                    required
                    value={regFirstname}
                    onChange={(e) => setRegFirstname(e.target.value)}
                    placeholder="e.g. Emmanuel"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Other Name (Optional)</label>
                <input
                  type="text"
                  value={regOtherName}
                  onChange={(e) => setRegOtherName(e.target.value)}
                  placeholder="e.g. Chukwudi"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Whatsapp Number *</label>
                  <input
                    type="tel"
                    required
                    value={regWhatsapp}
                    onChange={(e) => setRegWhatsapp(e.target.value)}
                    placeholder="e.g. +2348031112233"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Home Address</label>
                <input
                  type="text"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                  placeholder="12 Allen Avenue, Ikeja, Lagos"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                />
              </div>

              {/* DATE OF BIRTH */}
              <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-2xl space-y-2">
                <label className="block text-xs font-bold text-rccg-blue flex items-center gap-1.5">
                  <span>🎂 Date of Birth (Day & Month)</span>
                </label>
                <p className="text-[11px] text-slate-500 font-medium">Used to send automated birthday greetings & announcements.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Day</label>
                    <select
                      value={regDobDay}
                      onChange={(e) => setRegDobDay(parseInt(e.target.value) || 1)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Month</label>
                    <select
                      value={regDobMonth}
                      onChange={(e) => setRegDobMonth(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    >
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={regGender}
                    onChange={(e) => setRegGender(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Marital Status</label>
                  <select
                    value={regMaritalStatus}
                    onChange={(e) => setRegMaritalStatus(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800"
                  >
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Engaged">Engaged</option>
                    <option value="Widowed">Widowed</option>
                    <option value="Divorced">Divorced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
                <select
                  value={regDepartment}
                  onChange={(e) => setRegDepartment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800"
                >
                  <option value="">None / Not Assigned Yet</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.name}>{dept.name}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold uppercase tracking-wider rounded-2xl shadow-lg transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Submit Member Profile</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (ssoLoadingMessage) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex flex-col items-center justify-center p-6 text-white font-sans select-none">
        <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 p-3 mb-6 shadow-2xl flex items-center justify-center animate-pulse">
          <img src={org.logoUrl} alt="Parish Logo" className="w-full h-full object-contain" />
        </div>
        <div className="w-10 h-10 border-4 border-white/10 border-t-amber-400 rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold tracking-tight text-white mb-2">Authenticating Single Sign-On</h2>
        <p className="text-xs text-slate-400 max-w-sm text-center leading-relaxed">
          {ssoLoadingMessage}
        </p>
      </div>
    );
  }

  if (viewMode === 'youth') {
    return (
      <YouthMinistryWebsite
        onReturnToMain={() => {
          setViewMode('website');
          if (window.location.hash === '#youth') {
            window.location.hash = '';
          }
        }}
        onOpenPortal={() => setViewMode('portal')}
        parishName={org.parishName}
      />
    );
  }

  if (viewMode === 'website') {
    return (
      <ChurchWebsite
        onOpenPortal={() => setViewMode('portal')}
        onOpenYouthMinistry={() => {
          setViewMode('youth');
          window.location.hash = 'youth';
        }}
        parishName={org.parishName}
        customEvents={events}
      />
    );
  }

  if (!currentUser) {
    return (
      <LoginPage
        onLoginSuccess={(u) => {
          setCurrentUser(u);
          showNotification(`Welcome back, ${u.fullName}! Signed in successfully.`);
        }}
        availableUsers={users}
        orgSetting={org}
      />
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-100 flex font-sans select-none">
      {currentUser?.mustChangePassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 to-rccg-navy px-6 py-5 text-white">
              <div className="flex items-center space-x-2.5">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold tracking-wide">Set Your New Password</h3>
                  <p className="text-xs text-slate-300 mt-0.5">For security, please change your temporary password before continuing.</p>
                </div>
              </div>
            </div>
            <form onSubmit={handleMandatoryPasswordChange} className="p-6 space-y-4">
              {changePasswordError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {changePasswordError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Current / Temporary Password</label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    placeholder="Enter your temporary password"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rccg-blue"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                    aria-label="Toggle current password visibility"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">New Password</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rccg-blue"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                    aria-label="Toggle new password visibility"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Confirm New Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rccg-blue"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={isChangingPassword}
                className="w-full py-3 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold uppercase tracking-wider shadow-md transition disabled:opacity-50"
              >
                {isChangingPassword ? 'Updating Password...' : 'Update Password & Continue'}
              </button>
            </form>
          </div>
        </div>
      )}

      {resendModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 to-rccg-navy px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center space-x-2.5">
                <Mail className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold tracking-wide">Edit Email & Resend Welcome</h3>
              </div>
              <button
                type="button"
                onClick={() => setResendModalMember(null)}
                className="text-slate-300 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmResendWelcome} className="p-6 space-y-4">
              <div>
                <p className="text-xs text-slate-500 mb-1">Member</p>
                <p className="text-sm font-bold text-slate-900">{resendModalMember.fullName}</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={resendModalEmail}
                  onChange={(e) => setResendModalEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rccg-blue focus:border-transparent"
                  autoFocus
                />
                <p className="text-[11px] text-slate-500 mt-1.5">
                  A fresh one-time password will be generated and sent to this email.
                </p>
              </div>
              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setResendModalMember(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResendingWelcome}
                  className="px-5 py-2 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold shadow-md transition disabled:opacity-50"
                >
                  {isResendingWelcome ? 'Sending...' : 'Send Welcome Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOBILE SIDEBAR OVERLAY */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden"
        />
      )}

      {/* SIDEBAR NAVIGATION CONTAINER */}
      <aside className={`rccg-gradient-header text-white flex flex-col justify-between h-screen fixed md:relative z-50 flex-shrink-0 transition-all duration-300 shadow-xl ${mobileSidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0'
        } ${isSidebarCollapsed ? 'md:w-20' : 'md:w-64'}`}>

        {/* BRANDING HEADER */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-white p-1 shadow-md flex-shrink-0 flex items-center justify-center">
              <img src={org.logoUrl} alt="Parish Logo" className="h-8 w-8 object-contain" />
            </div>
            {!isSidebarCollapsed && (
              <div className="overflow-hidden">
                <span className="bg-rccg-red text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider block w-max">
                  RCCG Parish
                </span>
                <h1 className="text-xs font-extrabold tracking-tight text-white truncate mt-0.5">
                  {org.parishName}
                </h1>
              </div>
            )}
          </div>

          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden md:flex p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition"
            title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* NAVIGATION ITEMS */}
        <div className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {!isSidebarCollapsed && (
            <div className="px-3 text-[10px] font-mono tracking-wider text-slate-400 uppercase mb-2">
              Main Menu
            </div>
          )}

          {/* DASHBOARD */}
          <button
            onClick={() => { setActiveTab('dashboard'); setMobileSidebarOpen(false); }}
            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'dashboard'
                ? 'bg-emerald-500/20 text-white border border-emerald-400/40 shadow-inner'
                : 'text-slate-200 hover:bg-white/10'
              }`}
            title="Dashboard"
          >
            <Church className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            {!isSidebarCollapsed && <span>Dashboard</span>}
          </button>

          {/* SERVICE REPORTS - SUPERADMIN, PASTOR, & HOD USHERING ONLY */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'Pastor' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin' ||
            currentUser?.role === 'ServiceCoordinator' ||
            (currentUser?.role === 'HOD' && getHodDepartment(currentUser) === 'Ushering & Protocol')) && (
              <button
                onClick={() => { setActiveTab('service-report'); setMobileSidebarOpen(false); }}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'service-report'
                    ? 'bg-emerald-500/20 text-white border border-emerald-400/40 shadow-inner'
                    : 'text-slate-200 hover:bg-white/10'
                  }`}
                title="Service Reports"
              >
                <FileText className="w-5 h-5 text-emerald-300 flex-shrink-0" />
                {!isSidebarCollapsed && (
                  <div className="flex-1 flex items-center justify-between">
                    <span>Service Reports</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-400 text-slate-950 rounded">New</span>
                  </div>
                )}
              </button>
            )}

          {/* EVENTS & CONFERENCES - ALL LEADERSHIP & WORKFORCE */}
          <button
            onClick={() => { setActiveTab('events'); setMobileSidebarOpen(false); }}
            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'events'
                ? 'bg-amber-500/20 text-white border border-amber-400/40 shadow-inner'
                : 'text-slate-200 hover:bg-white/10'
              }`}
            title="Events & Conferences"
          >
            <Calendar className="w-5 h-5 text-amber-300 flex-shrink-0" />
            {!isSidebarCollapsed && (
              <div className="flex-1 flex items-center justify-between">
                <span>Events &amp; Programs</span>
                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-amber-400 text-slate-950 rounded">New</span>
              </div>
            )}
          </button>

          {/* MEMBERSHIP */}
          <button
            onClick={() => { setActiveTab('membership'); setUserSubTab('portal-users'); setMobileSidebarOpen(false); }}
            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'membership'
                ? 'bg-emerald-500/20 text-white border border-emerald-400/40 shadow-inner'
                : 'text-slate-200 hover:bg-white/10'
              }`}
            title="Membership"
          >
            <UserCheck className="w-5 h-5 text-emerald-300 flex-shrink-0" />
            {!isSidebarCollapsed && <span>Membership</span>}
          </button>

          {/* DUTY MANAGEMENT - HODs & ADMINS */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin' ||
            currentUser?.role === 'Pastor' ||
            currentUser?.role === 'HOD') && (
              <button
                onClick={() => { setActiveTab('duty-management'); setMobileSidebarOpen(false); }}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'duty-management'
                    ? 'bg-emerald-500/20 text-white border border-emerald-400/40 shadow-inner'
                    : 'text-slate-200 hover:bg-white/10'
                  }`}
                title="Duty Management"
              >
                <Calendar className="w-5 h-5 text-amber-300 flex-shrink-0" />
                {!isSidebarCollapsed && <span>Duty Management</span>}
              </button>
            )}

          {/* REPORTS & REMITTANCE - USHERING HOD & ADMINS */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin' ||
            currentUser?.role === 'Pastor' ||
            (currentUser?.role === 'HOD' && getHodDepartment(currentUser)?.toLowerCase().includes('ushering'))) && (
              <button
                onClick={() => { setActiveTab('reports'); setMobileSidebarOpen(false); }}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'reports'
                    ? 'bg-emerald-500/20 text-white border border-emerald-400/40 shadow-inner'
                    : 'text-slate-200 hover:bg-white/10'
                  }`}
                title="Reports & Remittance"
              >
                <FileText className="w-5 h-5 text-cyan-300 flex-shrink-0" />
                {!isSidebarCollapsed && <span>Reports</span>}
              </button>
            )}

          {/* DEPARTMENTS - ADMIN / PASTOR ONLY (HIDDEN FOR HOD) */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin' ||
            currentUser?.role === 'Pastor') && (
            <button
              onClick={() => { setActiveTab('departments'); setDepartmentSubTab('departments-list'); setMobileSidebarOpen(false); }}
              className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'departments'
                  ? 'bg-indigo-500/20 text-white border border-indigo-400/40 shadow-inner'
                  : 'text-slate-200 hover:bg-white/10'
                }`}
              title="Departments"
            >
              <Building2 className="w-5 h-5 text-indigo-300 flex-shrink-0" />
              {!isSidebarCollapsed && <span>Departments</span>}
            </button>
          )}

          {/* USER MANAGEMENT - ADMIN / SUPERADMIN ONLY */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin') && (
            <button
              onClick={() => { setActiveTab('users'); setMobileSidebarOpen(false); }}
              className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'users'
                  ? 'bg-sky-500/20 text-white border border-sky-400/40 shadow-inner'
                  : 'text-slate-200 hover:bg-white/10'
                }`}
              title="User Management"
            >
              <Users className="w-5 h-5 text-sky-300 flex-shrink-0" />
              {!isSidebarCollapsed && <span>User Management</span>}
            </button>
          )}

          {/* FELLOWSHIP & OUTREACH - ADMINS, PASTOR, HOD FELLOWSHIP, HOD OUTREACH ONLY */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'Pastor' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin' ||
            (currentUser?.role === 'HOD' && (getHodDepartment(currentUser) === 'Follow-up & Welfare' || getHodDepartment(currentUser) === 'Evangelism & Outreach'))) && (
              <button
                onClick={() => { setActiveTab('fellowship'); setMobileSidebarOpen(false); }}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'fellowship'
                    ? 'bg-teal-500/20 text-white border border-teal-400/40 shadow-inner'
                    : 'text-slate-200 hover:bg-white/10'
                  }`}
                title="Fellowship & Outreach"
              >
                <HeartHandshake className="w-5 h-5 text-teal-300 flex-shrink-0" />
                {!isSidebarCollapsed && <span>Fellowship & Outreach</span>}
              </button>
            )}

          {/* SYSTEM SETUP - SYSTEM ADMIN & PASTOR ONLY */}
          {(currentUser?.role === 'SuperAdmin' || currentUser?.role === 'Pastor' || currentUser?.role === 'SystemAdmin' || currentUser?.role === 'Admin') && (
            <button
              onClick={() => { setActiveTab('setup'); setMobileSidebarOpen(false); }}
              className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-0' : 'space-x-3 px-3.5'} py-3 rounded-xl text-xs font-bold transition ${activeTab === 'setup'
                  ? 'bg-blue-500/20 text-white border border-blue-400/40 shadow-inner'
                  : 'text-slate-200 hover:bg-white/10'
                }`}
              title="System Setup"
            >
              <Settings className="w-5 h-5 text-slate-300 flex-shrink-0" />
              {!isSidebarCollapsed && (
                <div className="flex-1 flex items-center justify-between">
                  <span>System Setup</span>
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                </div>
              )}
            </button>
          )}
        </div>

        {/* USER PROFILE & LOGOUT FOOTER */}
        <div className="p-3 border-t border-white/10 bg-slate-900/40">
          <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'} gap-2`}>
            {!isSidebarCollapsed && (
              <div className="flex items-center space-x-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center text-xs font-extrabold flex-shrink-0">
                  {currentUser.fullName.charAt(0)}
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-white truncate">{currentUser.fullName}</div>
                  <div className="text-[10px] text-emerald-300 font-mono truncate uppercase">{currentUser.role}</div>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                clearAuthSession();
                setCurrentUser(null);
                showNotification('Signed out of portal session.', 'success');
              }}
              title="Sign Out"
              className="p-2 rounded-lg bg-red-500/20 hover:bg-red-600 text-red-200 hover:text-white transition flex items-center justify-center flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT WORKSPACE AREA */}
      <div className="flex-1 flex flex-col h-screen min-w-0 overflow-hidden">
        {/* TOP WORKSPACE HEADER BAR */}
        <header className="bg-white border-b border-slate-200 h-16 px-4 sm:px-8 flex items-center justify-between flex-shrink-0 z-30 shadow-xs">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-400 font-medium">Portal /</span>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 capitalize tracking-tight flex items-center gap-2">
                {activeTab === 'dashboard' && <Church className="w-4 h-4 text-emerald-600" />}
                {activeTab === 'service-report' && <FileText className="w-4 h-4 text-emerald-600" />}
                {activeTab === 'events' && <Calendar className="w-4 h-4 text-amber-600" />}
                {activeTab === 'membership' && <UserCheck className="w-4 h-4 text-emerald-600" />}
                {activeTab === 'departments' && <Building2 className="w-4 h-4 text-indigo-600" />}
                {activeTab === 'users' && <Users className="w-4 h-4 text-sky-600" />}
                {activeTab === 'fellowship' && <HeartHandshake className="w-4 h-4 text-teal-600" />}
                {activeTab === 'setup' && <Settings className="w-4 h-4 text-blue-600" />}
                <span>{activeTab.replace('-', ' ')}</span>
              </h2>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={() => setViewMode('website')}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition flex items-center space-x-1.5 shadow-sm"
              title="View Public Church Website"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden sm:inline">Public Website</span>
            </button>

            <div className="hidden sm:flex items-center space-x-2 text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
              <Activity className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>Currency: <strong className="text-slate-800">{org.baseCurrency}</strong></span>
            </div>

          </div>
        </header>

        {/* Global Notification Banner */}
        {notification && (
          <div className={`py-3 px-4 shadow-md text-white text-sm font-medium flex items-center justify-center space-x-2 transition flex-shrink-0 ${notification.type === 'success' ? 'bg-rccg-green' : 'bg-rccg-red'
            }`}>
            {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span>{notification.message}</span>
          </div>
        )}

        {/* Main Content Body */}
        <main className="p-3 sm:p-8 flex-1 w-full overflow-y-auto min-h-0 bg-slate-100 pb-24 md:pb-8 touch-scroll">
          <div className="max-w-7xl mx-auto">
            {/* DASHBOARD TAB */}
            {activeTab === 'dashboard' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* LEFT / MAIN COLUMN */}
                <div className="lg:col-span-8 space-y-6">
                  {/* Welcome Banner */}
                  <div className="bg-gradient-to-r from-rccg-navy via-slate-900 to-rccg-blue text-white p-6 rounded-2xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        {currentUser?.role === 'HOD' && getHodDepartment(currentUser)
                          ? `HOD • ${getHodDepartment(currentUser)}`
                          : currentUser?.role}
                      </span>
                      <h2 className="text-2xl font-bold tracking-tight">
                        Welcome back, {currentUser?.fullName}!
                      </h2>
                      <p className="text-slate-300 text-xs sm:text-sm">
                        Real-time parish attendance, offerings, membership, and upcoming events.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 pt-2">
                        {(currentUser?.role === 'SuperAdmin' ||
                          currentUser?.role === 'Pastor' ||
                          currentUser?.role === 'SystemAdmin' ||
                          currentUser?.role === 'Admin' ||
                          currentUser?.role === 'ServiceCoordinator' ||
                          (currentUser?.role === 'HOD' && getHodDepartment(currentUser) === 'Ushering & Protocol')) && (
                          <button
                            onClick={() => setActiveTab('service-report')}
                            className="bg-white text-rccg-navy hover:bg-slate-100 font-bold text-xs px-4 py-2 rounded-xl shadow transition flex items-center space-x-1.5 cursor-pointer"
                          >
                            <PlusCircle className="w-4 h-4 text-rccg-blue" />
                            <span>Submit Service Report</span>
                          </button>
                        )}
                        <button
                          onClick={() => setActiveTab('membership')}
                          className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
                        >
                          View Members
                        </button>
                      </div>
                    </div>
                    <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-white/10 border border-white/20 items-center justify-center text-2xl font-extrabold text-white flex-shrink-0">
                      {currentUser?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  </div>

                  {/* 4 Compact KPI Stat Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <Users className="w-5 h-5 text-rccg-blue" />
                      </div>
                      <div>
                        <div className="text-xl font-extrabold text-slate-900">
                          {reports.reduce((sum, r) => sum + r.totalAttendance, 0).toLocaleString()}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">Attendance</div>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                        <DollarSign className="w-5 h-5 text-rccg-green" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-lg font-extrabold text-slate-900 truncate">
                          {org.baseCurrency} {reports.reduce((sum, r) => sum + r.totalOffering, 0).toLocaleString()}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">Offerings</div>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <div className="text-xl font-extrabold text-slate-900">
                          {reports.reduce((sum, r) => sum + r.firstTimersCount, 0)}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">First Timers</div>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center flex-shrink-0">
                        <HeartHandshake className="w-5 h-5 text-rccg-red" />
                      </div>
                      <div>
                        <div className="text-xl font-extrabold text-slate-900">
                          {reports.reduce((sum, r) => sum + r.newConvertsCount, 0)}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">Souls Won</div>
                      </div>
                    </div>
                  </div>

                  {/* Department & Membership Overview Card */}
                  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">Parish Departments &amp; Workforce</h3>
                        <p className="text-xs text-slate-500">Active member distribution across departments</p>
                      </div>
                      <span className="text-xs font-bold text-rccg-blue bg-blue-50 px-3 py-1 rounded-full">
                        {members.length} Members
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                      <div className="sm:col-span-4 flex items-center justify-center">
                        <div className="w-32 h-32 rounded-full border-[10px] border-rccg-blue/20 flex flex-col items-center justify-center bg-slate-50 relative">
                          <span className="text-2xl font-extrabold text-slate-900">{members.length}</span>
                          <span className="text-[11px] font-semibold text-slate-500">Total Members</span>
                        </div>
                      </div>

                      <div className="sm:col-span-8 space-y-3">
                        {departments.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No departments configured yet.</p>
                        ) : (
                          departments.slice(0, 5).map((dept, idx) => {
                            const count = members.filter(m => m.assignedDepartment === dept.name).length;
                            const pct = members.length > 0 ? Math.round((count / members.length) * 100) : 0;
                            const barColors = ['bg-rccg-blue', 'bg-emerald-500', 'bg-amber-500', 'bg-indigo-500', 'bg-rose-500'];
                            return (
                              <div key={dept.id} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-slate-700 truncate">{dept.name}</span>
                                  <span className="font-bold text-slate-900">{count}</span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                                    style={{ width: `${Math.max(pct, count > 0 ? 8 : 0)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Recent Service Reports Table */}
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="text-base font-bold text-slate-900">Recent Service Submissions</h3>
                      <span className="text-xs text-slate-500">Showing {reports.length} records</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-bold tracking-wider">
                          <tr>
                            <th className="py-3 px-5">Service &amp; Category</th>
                            <th className="py-3 px-5">Date</th>
                            <th className="py-3 px-5">Preacher / Minister</th>
                            <th className="py-3 px-5">Total Headcount</th>
                            <th className="py-3 px-5">Total Offering</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {reports.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                                No service reports submitted yet.
                              </td>
                            </tr>
                          ) : (
                            reports.slice(0, 5).map((r) => (
                              <tr key={r.id} className="hover:bg-slate-50/80 transition">
                                <td className="py-3.5 px-5 font-semibold text-slate-900">
                                  <div>{r.serviceTypeName}</div>
                                  <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${r.category === 'Sunday' ? 'bg-blue-100 text-rccg-blue' : 'bg-emerald-100 text-rccg-green'}`}>
                                    {r.category} Service
                                  </span>
                                </td>
                                <td className="py-3.5 px-5 text-xs">{r.serviceDate}</td>
                                <td className="py-3.5 px-5 text-xs font-medium text-slate-700">
                                  {r.preacherName ? r.preacherName : <span className="text-slate-400 italic">Embedded Breakdown</span>}
                                </td>
                                <td className="py-3.5 px-5 font-bold text-slate-900">{r.totalAttendance}</td>
                                <td className="py-3.5 px-5 font-extrabold text-rccg-green">
                                  {org.baseCurrency} {r.totalOffering.toLocaleString()}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* RIGHT ACTIVITY PANEL */}
                <div className="lg:col-span-4 space-y-6">
                  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                    <h3 className="text-lg font-bold text-slate-900">Parish Activity</h3>

                    {/* Upcoming Events */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Upcoming Events</span>
                        <button
                          onClick={() => setActiveTab('events')}
                          className="text-xs font-bold text-rccg-blue hover:underline cursor-pointer"
                        >
                          View all
                        </button>
                      </div>
                      {events.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-2">No upcoming events.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {events.slice(0, 3).map((ev) => (
                            <div key={ev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-3">
                              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center flex-shrink-0">
                                <Calendar className="w-4 h-4 text-rccg-blue" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{ev.title}</p>
                                <p className="text-[11px] text-slate-500 truncate">{ev.timeString || ev.venue}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Recent Members */}
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Recent Members</span>
                        <button
                          onClick={() => setActiveTab('membership')}
                          className="text-xs font-bold text-rccg-blue hover:underline cursor-pointer"
                        >
                          View all
                        </button>
                      </div>
                      {members.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-2">No members registered yet.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {members.slice(0, 4).map((m) => (
                            <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-3">
                              <div className="w-9 h-9 rounded-full bg-rccg-navy text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                                {m.fullName?.charAt(0)?.toUpperCase() || 'M'}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{m.fullName}</p>
                                <p className="text-[11px] text-slate-500 truncate">{m.assignedDepartment || m.role || 'Member'}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SERVICE REPORTING TAB - Dynamic Form Engine & Filter Analytics */}
            {activeTab === 'service-report' && (
              <div className="max-w-5xl mx-auto space-y-6">
                {/* SUB-TAB SWITCHER */}
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-200 flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setServiceReportSubTab('entry')}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 cursor-pointer ${serviceReportSubTab === 'entry'
                        ? 'bg-rccg-blue text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Submit Service Report</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceReportSubTab('filter-reports')}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 cursor-pointer ${serviceReportSubTab === 'filter-reports'
                        ? 'bg-rccg-blue text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                  >
                    <Sliders className="w-4 h-4" />
                    <span>Filtered Reports & PDF Export ({reports.filter(r => {
                      if (filterStartDate && r.serviceDate < filterStartDate) return false;
                      if (filterEndDate && r.serviceDate > filterEndDate) return false;
                      if (filterServiceTypeName !== 'All' && r.serviceTypeName !== filterServiceTypeName) return false;
                      return true;
                    }).length})</span>
                  </button>
                </div>

                {/* TAB 1: SUBMIT SERVICE REPORT FORM */}
                {serviceReportSubTab === 'entry' && (
                  <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="p-2.5 bg-rccg-blue/10 rounded-xl text-rccg-blue">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-slate-900">Service Attendance & Financial Report</h2>
                          <p className="text-xs text-slate-500">Dynamic workflow adapts based on Midweek vs Sunday service category selection.</p>
                        </div>
                      </div>
                    </div>

                    <form onSubmit={handleServiceReportSubmit} className="space-y-6">
                      {/* Category & Service Type Selector */}
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                        <h3 className="text-md font-bold text-slate-900 flex items-center space-x-2 border-b pb-3">
                          <Calendar className="w-5 h-5 text-rccg-blue" />
                          <span>1. Service Type & Date Configuration</span>
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Service Category</label>
                            <div className="grid grid-cols-2 gap-3">
                              <button
                                type="button"
                                onClick={() => { setServiceCategory('Sunday'); setServiceTypeName('Sunday 1st Service'); }}
                                className={`py-3 px-4 rounded-xl text-xs font-bold border text-center transition ${serviceCategory === 'Sunday'
                                    ? 'bg-rccg-blue text-white border-rccg-blue shadow-md'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                  }`}
                              >
                                Sunday Service
                              </button>
                              <button
                                type="button"
                                onClick={() => { setServiceCategory('Midweek'); setServiceTypeName('Digging Deep'); }}
                                className={`py-3 px-4 rounded-xl text-xs font-bold border text-center transition ${serviceCategory === 'Midweek'
                                    ? 'bg-rccg-green text-white border-rccg-green shadow-md'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                  }`}
                              >
                                Midweek Service
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Service Name</label>
                            <select
                              value={serviceTypeName}
                              onChange={(e) => setServiceTypeName(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rccg-blue"
                            >
                              {serviceCategory === 'Sunday' ? (
                                <>
                                  <option value="Sunday 1st Service">Sunday 1st Service</option>
                                  <option value="Sunday 2nd Service">Sunday 2nd Service</option>
                                </>
                              ) : (
                                <>
                                  <option value="Digging Deep (Midweek)">Digging Deep (Midweek)</option>
                                  <option value="Faith Clinic (Midweek)">Faith Clinic (Midweek)</option>
                                  <option value="Holy Ghost Night Vigil">Holy Ghost Night Vigil</option>
                                </>
                              )}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Service Date</label>
                          <input
                            type="date"
                            value={serviceDate}
                            onChange={(e) => setServiceDate(e.target.value)}
                            className="w-full sm:w-1/2 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rccg-blue"
                          />
                        </div>
                      </div>

                      {/* Attendance & Demographics Input Section */}
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                        <div className="flex justify-between items-center border-b pb-3">
                          <h3 className="text-md font-bold text-slate-900 flex items-center space-x-2">
                            <Users className="w-5 h-5 text-rccg-blue" />
                            <span>2. Headcount & Demographics</span>
                          </h3>
                          <div className="bg-blue-50 text-rccg-blue px-3 py-1 rounded-full text-xs font-bold">
                            Calculated Total: {totalCalculatedAttendance}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Men Count</label>
                            <input
                              type="number"
                              min="0"
                              value={menCount}
                              onChange={(e) => setMenCount(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Women Count</label>
                            <input
                              type="number"
                              min="0"
                              value={womenCount}
                              onChange={(e) => setWomenCount(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Children Count</label>
                            <input
                              type="number"
                              min="0"
                              value={childrenCount}
                              onChange={(e) => setChildrenCount(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">First Timers Registered</label>
                            <input
                              type="number"
                              min="0"
                              value={firstTimers}
                              onChange={(e) => setFirstTimers(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">New Converts (Souls Won)</label>
                            <input
                              type="number"
                              min="0"
                              value={newConverts}
                              onChange={(e) => setNewConverts(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Dynamic Financial & Preacher Sub-Workflow */}
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                        <div className="flex justify-between items-center border-b pb-3">
                          <h3 className="text-md font-bold text-slate-900 flex items-center space-x-2">
                            <DollarSign className="w-5 h-5 text-rccg-green" />
                            <span>3. {serviceCategory === 'Midweek' ? 'Midweek Preacher & Financial Summary' : 'Sunday Offering Embedded Accounts Breakdown'}</span>
                          </h3>
                          <div className="bg-emerald-50 text-rccg-green px-3 py-1 rounded-full text-xs font-bold">
                            Total Offering: {org.baseCurrency} {totalCalculatedOffering.toLocaleString()}
                          </div>
                        </div>

                        {serviceCategory === 'Midweek' ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Preacher / Minister <span className="text-rccg-red">*</span></label>
                              <select
                                value={selectedPreacher}
                                onChange={(e) => setSelectedPreacher(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800"
                                required
                              >
                                {ministers.map((m) => (
                                  <option key={m.id} value={m.fullName}>{m.title} {m.fullName}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Summary Offering Amount ({org.baseCurrency})</label>
                              <input
                                type="number"
                                min="0"
                                value={midweekOffering}
                                onChange={(e) => setMidweekOffering(parseFloat(e.target.value) || 0)}
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <p className="text-xs text-slate-500">Enter line-item amounts for each offering category configured under Parish Setup. Expand any offering to optionally count Naira notes (1,000 to 50):</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {sundayOfferings.map((item, idx) => {
                                const denomTotal = calculateDenominationTotal(item.denominations);
                                const hasDenomData = denomTotal > 0;
                                const isMatch = hasDenomData && denomTotal === item.amount;

                                return (
                                  <div key={item.categoryId} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 transition">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                      <div>
                                        <span className="text-xs font-bold text-slate-800 block">{item.name}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleToggleOfferingBreakdown(idx)}
                                          className="text-[11px] font-semibold text-rccg-blue hover:text-rccg-navy transition flex items-center space-x-1 mt-0.5 cursor-pointer"
                                        >
                                          <Sliders className="w-3 h-3 text-rccg-blue" />
                                          <span>{item.isBreakdownOpen ? 'Hide Note Count' : 'Count Notes (1000, 500, 200, 100, 50)'}</span>
                                          {hasDenomData && (
                                            <span className="ml-1 px-2 py-0.2 rounded-full text-[10px] font-mono font-bold bg-purple-100 text-purple-800">
                                              Counted: ₦{denomTotal.toLocaleString()}
                                            </span>
                                          )}
                                        </button>
                                      </div>

                                      <div className="flex items-center space-x-2">
                                        <span className="text-xs font-bold text-slate-400">{org.baseCurrency}</span>
                                        <input
                                          type="number"
                                          min="0"
                                          value={item.amount || ''}
                                          onChange={(e) => handleSundayOfferingChange(idx, parseFloat(e.target.value) || 0)}
                                          placeholder="0"
                                          className="w-32 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-sm font-extrabold text-slate-900 text-right focus:ring-2 focus:ring-rccg-blue"
                                        />
                                      </div>
                                    </div>

                                    {/* COLLAPSIBLE CURRENCY DENOMINATION BREAKDOWN */}
                                    {item.isBreakdownOpen && (
                                      <div className="pt-3 border-t border-slate-200 bg-white p-3.5 rounded-xl space-y-3 animate-fadeIn">
                                        <div className="flex justify-between items-center text-xs">
                                          <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                                            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                                            <span>Notes Count Breakdown (Optional)</span>
                                          </span>

                                          {hasDenomData && (
                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isMatch ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                              }`}>
                                              {isMatch ? `✓ Matches ₦${item.amount.toLocaleString()}` : `Notes Sum: ₦${denomTotal.toLocaleString()}`}
                                            </span>
                                          )}
                                        </div>

                                        <div className="grid grid-cols-5 gap-2">
                                          <div>
                                            <label className="block text-[10px] font-bold text-slate-600 text-center mb-1">₦1,000</label>
                                            <input
                                              type="number"
                                              min="0"
                                              value={item.denominations?.n1000 || ''}
                                              onChange={(e) => handleDenominationChange(idx, 'n1000', parseInt(e.target.value) || 0)}
                                              placeholder="0"
                                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-center"
                                            />
                                            <span className="block text-[9px] text-slate-400 text-center mt-0.5">
                                              =₦{((item.denominations?.n1000 || 0) * 1000).toLocaleString()}
                                            </span>
                                          </div>

                                          <div>
                                            <label className="block text-[10px] font-bold text-slate-600 text-center mb-1">₦500</label>
                                            <input
                                              type="number"
                                              min="0"
                                              value={item.denominations?.n500 || ''}
                                              onChange={(e) => handleDenominationChange(idx, 'n500', parseInt(e.target.value) || 0)}
                                              placeholder="0"
                                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-center"
                                            />
                                            <span className="block text-[9px] text-slate-400 text-center mt-0.5">
                                              =₦{((item.denominations?.n500 || 0) * 500).toLocaleString()}
                                            </span>
                                          </div>

                                          <div>
                                            <label className="block text-[10px] font-bold text-slate-600 text-center mb-1">₦200</label>
                                            <input
                                              type="number"
                                              min="0"
                                              value={item.denominations?.n200 || ''}
                                              onChange={(e) => handleDenominationChange(idx, 'n200', parseInt(e.target.value) || 0)}
                                              placeholder="0"
                                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-center"
                                            />
                                            <span className="block text-[9px] text-slate-400 text-center mt-0.5">
                                              =₦{((item.denominations?.n200 || 0) * 200).toLocaleString()}
                                            </span>
                                          </div>

                                          <div>
                                            <label className="block text-[10px] font-bold text-slate-600 text-center mb-1">₦100</label>
                                            <input
                                              type="number"
                                              min="0"
                                              value={item.denominations?.n100 || ''}
                                              onChange={(e) => handleDenominationChange(idx, 'n100', parseInt(e.target.value) || 0)}
                                              placeholder="0"
                                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-center"
                                            />
                                            <span className="block text-[9px] text-slate-400 text-center mt-0.5">
                                              =₦{((item.denominations?.n100 || 0) * 100).toLocaleString()}
                                            </span>
                                          </div>

                                          <div>
                                            <label className="block text-[10px] font-bold text-slate-600 text-center mb-1">₦50</label>
                                            <input
                                              type="number"
                                              min="0"
                                              value={item.denominations?.n50 || ''}
                                              onChange={(e) => handleDenominationChange(idx, 'n50', parseInt(e.target.value) || 0)}
                                              placeholder="0"
                                              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-center"
                                            />
                                            <span className="block text-[9px] text-slate-400 text-center mt-0.5">
                                              =₦{((item.denominations?.n50 || 0) * 50).toLocaleString()}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 4. SERVICE EXPENSES & REMITTANCE SUMMARY */}
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3">
                          <h3 className="text-md font-bold text-slate-900 flex items-center space-x-2">
                            <Receipt className="w-5 h-5 text-amber-600" />
                            <span>4. Service Expenses & Financial Remittance Summary</span>
                          </h3>
                          <button
                            type="button"
                            onClick={handleAddExpenseItem}
                            className="px-3.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition flex items-center space-x-1 cursor-pointer border border-amber-200"
                          >
                            <Plus className="w-3.5 h-3.5 text-amber-600" />
                            <span>Add Expense Line Item</span>
                          </button>
                        </div>

                        <p className="text-xs text-slate-500">
                          Record any service-related expenses or instant cash disbursements (e.g. Guest Minister Honorarium, Fuel for Generator, Refreshments, Transportation). Deductions will be automatically subtracted from Gross Collection to compute Net Remittance.
                        </p>

                        {/* EXPENSES LINE ITEMS */}
                        {serviceExpenses.length > 0 ? (
                          <div className="space-y-3">
                            {serviceExpenses.map((exp) => (
                              <div key={exp.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                                <div className="sm:col-span-4">
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Expense Category</label>
                                  <select
                                    value={exp.category}
                                    onChange={(e) => handleUpdateExpenseItem(exp.id, 'category', e.target.value)}
                                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                                  >
                                    <option value="Guest Minister Honorarium">Guest Minister Honorarium</option>
                                    <option value="Fuel / Generator">Fuel / Generator</option>
                                    <option value="Refreshments & Welfare">Refreshments & Welfare</option>
                                    <option value="Transportation / Logistics">Transportation / Logistics</option>
                                    <option value="Media & Sound Equipment">Media & Sound Equipment</option>
                                    <option value="Maintenance / Miscellaneous">Maintenance / Miscellaneous</option>
                                  </select>
                                </div>

                                <div className="sm:col-span-4">
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Description / Purpose</label>
                                  <input
                                    type="text"
                                    value={exp.description}
                                    onChange={(e) => handleUpdateExpenseItem(exp.id, 'description', e.target.value)}
                                    placeholder="e.g. Fuel for generator during 1st service"
                                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                                  />
                                </div>

                                <div className="sm:col-span-3">
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Amount ({org.baseCurrency})</label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={exp.amount || ''}
                                    onChange={(e) => handleUpdateExpenseItem(exp.id, 'amount', parseFloat(e.target.value) || 0)}
                                    placeholder="0"
                                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 text-right focus:ring-2 focus:ring-rccg-blue"
                                  />
                                </div>

                                <div className="sm:col-span-1 flex justify-end pt-2 sm:pt-4">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveExpenseItem(exp.id)}
                                    className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                                    title="Remove expense line"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                            <p className="text-xs text-slate-400 font-medium">No service expenses recorded yet.</p>
                            <button
                              type="button"
                              onClick={handleAddExpenseItem}
                              className="mt-2 text-xs font-bold text-rccg-blue hover:underline inline-flex items-center space-x-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Expense Line Item</span>
                            </button>
                          </div>
                        )}

                        {/* FINANCIAL REMITTANCE SUMMARY BOX */}
                        <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-inner grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="border-b sm:border-b-0 sm:border-r border-slate-800 pb-3 sm:pb-0 sm:pr-4">
                            <span className="block text-xs font-medium text-slate-400 uppercase tracking-wider">Gross Total Collection</span>
                            <span className="text-xl font-black text-emerald-400 mt-1 block">
                              {org.baseCurrency} {totalCalculatedGrossOffering.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400">Total collected before expenses</span>
                          </div>

                          <div className="border-b sm:border-b-0 sm:border-r border-slate-800 pb-3 sm:pb-0 sm:pr-4">
                            <span className="block text-xs font-medium text-slate-400 uppercase tracking-wider">Total Expenses Deducted</span>
                            <span className="text-xl font-black text-rose-400 mt-1 block">
                              - {org.baseCurrency} {totalCalculatedExpenses.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400">{serviceExpenses.length} expense line item(s)</span>
                          </div>

                          <div>
                            <span className="block text-xs font-medium text-amber-300 uppercase tracking-wider">Net Remittance Total</span>
                            <span className="text-2xl font-black text-amber-400 mt-1 block">
                              {org.baseCurrency} {totalCalculatedNetOffering.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-emerald-400 font-semibold">Final net amount to be remitted/banked</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end space-x-4">
                        <button
                          type="button"
                          onClick={() => setActiveTab('dashboard')}
                          className="px-6 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-8 py-3 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-sm font-bold shadow-md flex items-center space-x-2"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          <span>Submit Service Report</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* TAB 2: FILTERED REPORTS & PDF EXPORT */}
                {serviceReportSubTab === 'filter-reports' && (() => {
                  const filteredReports = reports.filter((rep) => {
                    if (filterStartDate && rep.serviceDate < filterStartDate) return false;
                    if (filterEndDate && rep.serviceDate > filterEndDate) return false;
                    if (filterServiceTypeName !== 'All' && rep.serviceTypeName !== filterServiceTypeName) return false;
                    return true;
                  });

                  const totalFilteredAttendance = filteredReports.reduce((sum, r) => sum + r.totalAttendance, 0);
                  const totalFilteredMen = filteredReports.reduce((sum, r) => sum + r.menCount, 0);
                  const totalFilteredWomen = filteredReports.reduce((sum, r) => sum + r.womenCount, 0);
                  const totalFilteredChildren = filteredReports.reduce((sum, r) => sum + r.childrenCount, 0);
                  const totalFilteredFirstTimers = filteredReports.reduce((sum, r) => sum + r.firstTimersCount, 0);
                  const totalFilteredSoulsWon = filteredReports.reduce((sum, r) => sum + r.newConvertsCount, 0);
                  const totalFilteredGrossOffering = filteredReports.reduce((sum, r) => sum + r.totalOffering, 0);
                  const totalFilteredExpenses = filteredReports.reduce((sum, r) => sum + (r.totalExpenses || 0), 0);
                  const totalFilteredNetOffering = filteredReports.reduce((sum, r) => sum + (r.netOffering ?? r.totalOffering), 0);

                  return (
                    <div className="space-y-6 animate-fadeIn">
                      {/* FILTER CONTROL CARD */}
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
                          <div>
                            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                              <Sliders className="w-5 h-5 text-rccg-blue" />
                              <span>Service Reports Analytics & Filtering</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">Filter by date range, specific service type, and report category (Financial vs Demographics).</p>
                          </div>

                          <div className="flex items-center space-x-3">
                            <button
                              type="button"
                              onClick={handleDownloadPDFReport}
                              className="px-4 py-2.5 rounded-xl bg-rccg-red hover:bg-red-800 text-white text-xs font-bold transition flex items-center space-x-2 cursor-pointer shadow-md"
                            >
                              <Download className="w-4 h-4" />
                              <span>Download PDF Report</span>
                            </button>
                          </div>
                        </div>

                        {/* FILTERS INPUT GRID */}
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">From Date</label>
                            <input
                              type="date"
                              value={filterStartDate}
                              onChange={(e) => setFilterStartDate(e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">To Date</label>
                            <input
                              type="date"
                              value={filterEndDate}
                              onChange={(e) => setFilterEndDate(e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Service Type</label>
                            <select
                              value={filterServiceTypeName}
                              onChange={(e) => setFilterServiceTypeName(e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                            >
                              <option value="All">All Service Types</option>
                              {serviceTypes.map(st => (
                                <option key={st.id} value={st.name}>{st.name}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Report Category</label>
                            <select
                              value={filterReportType}
                              onChange={(e) => setFilterReportType(e.target.value as any)}
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                            >
                              <option value="All">All Categories (Financial & Demographics)</option>
                              <option value="Demographics">Demographics & Attendance Only</option>
                              <option value="Financial">Financial & Offerings Only</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* FILTERED SUMMARY METRIC CARDS */}
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Matching Reports</span>
                          <div className="text-2xl font-extrabold text-slate-900 mt-1">{filteredReports.length} Services</div>
                          <span className="text-xs text-slate-400 mt-1 block">In selected period</span>
                        </div>

                        {filterReportType !== 'Financial' && (
                          <>
                            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Total Attendance</span>
                              <div className="text-2xl font-extrabold text-rccg-blue mt-1">{totalFilteredAttendance.toLocaleString()}</div>
                              <span className="text-xs text-slate-500 mt-1 block">M: {totalFilteredMen} | W: {totalFilteredWomen} | C: {totalFilteredChildren}</span>
                            </div>

                            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">1st Timers & Souls Won</span>
                              <div className="text-2xl font-extrabold text-amber-600 mt-1">{totalFilteredFirstTimers} / {totalFilteredSoulsWon}</div>
                              <span className="text-xs text-rccg-red font-semibold mt-1 block">{totalFilteredSoulsWon} New Converts Logged</span>
                            </div>
                          </>
                        )}

                        {filterReportType !== 'Demographics' && (
                          <>
                            <div className="bg-emerald-50/50 p-5 rounded-2xl shadow-sm border border-emerald-200">
                              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">Gross Offering</span>
                              <div className="text-2xl font-extrabold text-emerald-700 mt-1">{org.baseCurrency} {totalFilteredGrossOffering.toLocaleString()}</div>
                              <span className="text-xs text-emerald-600 font-medium mt-1 block">Total collection</span>
                            </div>

                            <div className="bg-rose-50/50 p-5 rounded-2xl shadow-sm border border-rose-200">
                              <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider block">Expenses Deducted</span>
                              <div className="text-2xl font-extrabold text-rose-700 mt-1">- {org.baseCurrency} {totalFilteredExpenses.toLocaleString()}</div>
                              <span className="text-xs text-rose-600 font-medium mt-1 block">Service disbursements</span>
                            </div>

                            <div className="bg-amber-50/50 p-5 rounded-2xl shadow-sm border border-amber-200">
                              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">Net Remittance Total</span>
                              <div className="text-2xl font-extrabold text-amber-700 mt-1">{org.baseCurrency} {totalFilteredNetOffering.toLocaleString()}</div>
                              <span className="text-xs text-amber-600 font-bold mt-1 block">Net bank remittance</span>
                            </div>
                          </>
                        )}
                      </div>

                      {/* FILTERED TABLE */}
                      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Filtered Service Log Records ({filteredReports.length})</h4>
                          <span className="text-xs font-medium text-slate-500">Showing scope: {filterReportType}</span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase text-[11px]">
                                <th className="p-3.5">Date</th>
                                <th className="p-3.5">Service Name</th>
                                <th className="p-3.5">Category</th>
                                {filterReportType !== 'Financial' && (
                                  <>
                                    <th className="p-3.5 text-center">Men</th>
                                    <th className="p-3.5 text-center">Women</th>
                                    <th className="p-3.5 text-center">Children</th>
                                    <th className="p-3.5 text-center font-extrabold">Total Att.</th>
                                    <th className="p-3.5 text-center">1st Timers</th>
                                    <th className="p-3.5 text-center">Souls Won</th>
                                  </>
                                )}
                                {filterReportType !== 'Demographics' && (
                                  <>
                                    <th className="p-3.5 text-right font-extrabold">Gross ({org.baseCurrency})</th>
                                    <th className="p-3.5 text-right font-extrabold text-rose-600">Expenses ({org.baseCurrency})</th>
                                    <th className="p-3.5 text-right font-black text-amber-700">Net Total ({org.baseCurrency})</th>
                                  </>
                                )}
                                <th className="p-3.5">Preacher / Minister</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 font-medium text-slate-700">
                              {filteredReports.length === 0 ? (
                                <tr>
                                  <td colSpan={10} className="p-8 text-center text-slate-400">
                                    No service report records match your selected date range and filter criteria.
                                  </td>
                                </tr>
                              ) : (
                                filteredReports.map((r) => (
                                  <tr key={r.id} className="hover:bg-slate-50/80 transition">
                                    <td className="p-3.5 font-bold font-mono text-slate-900">{r.serviceDate}</td>
                                    <td className="p-3.5 font-semibold text-slate-800">{r.serviceTypeName}</td>
                                    <td className="p-3.5">
                                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${r.category === 'Sunday' ? 'bg-blue-100 text-rccg-blue' : 'bg-emerald-100 text-emerald-800'
                                        }`}>
                                        {r.category}
                                      </span>
                                    </td>
                                    {filterReportType !== 'Financial' && (
                                      <>
                                        <td className="p-3.5 text-center">{r.menCount}</td>
                                        <td className="p-3.5 text-center">{r.womenCount}</td>
                                        <td className="p-3.5 text-center">{r.childrenCount}</td>
                                        <td className="p-3.5 text-center font-extrabold text-rccg-blue">{r.totalAttendance}</td>
                                        <td className="p-3.5 text-center font-bold text-amber-700">{r.firstTimersCount}</td>
                                        <td className="p-3.5 text-center font-bold text-rccg-red">{r.newConvertsCount}</td>
                                      </>
                                    )}
                                    {filterReportType !== 'Demographics' && (
                                      <>
                                        <td className="p-3.5 text-right font-bold text-emerald-700">
                                          {org.baseCurrency} {r.totalOffering.toLocaleString()}
                                        </td>
                                        <td className="p-3.5 text-right font-bold text-rose-600">
                                          - {org.baseCurrency} {(r.totalExpenses || 0).toLocaleString()}
                                        </td>
                                        <td className="p-3.5 text-right font-black text-amber-700 bg-amber-50/30">
                                          {org.baseCurrency} {(r.netOffering ?? r.totalOffering).toLocaleString()}
                                        </td>
                                      </>
                                    )}
                                    <td className="p-3.5 font-medium text-slate-600">
                                      {r.preacherName || <span className="text-slate-400 italic">Parish Pastorate</span>}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* PARISH EVENTS & CONFERENCES MANAGEMENT TAB */}
            {activeTab === 'events' && (
              <div className="space-y-6">
                {/* EVENTS HEADER CARD */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                      <Calendar className="w-6 h-6 text-amber-500" />
                      <span>Parish Events &amp; Conferences Manager</span>
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">
                      Schedule kingdom gatherings, manage high-impact flyers, and allocate guest ministers and keynote speakers.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleOpenAddEventModal}
                      className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer transform hover:scale-102"
                    >
                      <PlusCircle className="w-4 h-4 text-slate-950" />
                      <span>Create New Event</span>
                    </button>
                  </div>
                </div>

                {/* METRIC STATS CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-2 h-full bg-amber-500"></div>
                    <div className="flex items-center justify-between text-slate-500 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Total Gatherings</span>
                      <Calendar className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-2xl font-extrabold text-slate-900">{events.length}</div>
                      {events.filter(e => e.status === 'Draft').length > 0 && (
                        <button
                          type="button"
                          onClick={() => setEventStatusFilter('Draft')}
                          className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 font-bold px-2 py-0.5 rounded-full hover:bg-amber-200 transition cursor-pointer"
                          title="Filter to view unpublished drafts"
                        >
                          {events.filter(e => e.status === 'Draft').length} Drafts
                        </button>
                      )}
                    </div>
                    <span className="text-xs text-slate-400 mt-1 block">Scheduled programs</span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-2 h-full bg-emerald-500"></div>
                    <div className="flex items-center justify-between text-slate-500 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Upcoming Events</span>
                      <Clock className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-600">
                      {events.filter(e => e.status === 'Upcoming').length}
                    </div>
                    <span className="text-xs text-slate-400 mt-1 block">Active on public site</span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-2 h-full bg-blue-500"></div>
                    <div className="flex items-center justify-between text-slate-500 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Featured Flyers</span>
                      <Sparkles className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="text-2xl font-extrabold text-blue-600">
                      {events.filter(e => e.isFeatured).length}
                    </div>
                    <span className="text-xs text-slate-400 mt-1 block">Homepage banner tier</span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-2 h-full bg-purple-500"></div>
                    <div className="flex items-center justify-between text-slate-500 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider">Speakers Roster</span>
                      <Users className="w-4 h-4 text-purple-500" />
                    </div>
                    <div className="text-2xl font-extrabold text-purple-600">
                      {events.reduce((sum, e) => sum + (e.speakers?.length || 0), 0)}
                    </div>
                    <span className="text-xs text-slate-400 mt-1 block">Allocated ministers</span>
                  </div>
                </div>

                {/* SEARCH & FILTERS BAR */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search events, theme, venue, or ministers..."
                      value={eventSearchQuery}
                      onChange={(e) => setEventSearchQuery(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3.5 py-2 text-xs font-medium focus:bg-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                    <div className="flex items-center space-x-1.5 shrink-0">
                      <span className="text-[11px] font-bold text-slate-500 uppercase">Category:</span>
                      <select
                        value={eventCategoryFilter}
                        onChange={(e) => setEventCategoryFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700"
                      >
                        <option value="All">All Categories</option>
                        <option value="Praise & Worship">Praise &amp; Worship</option>
                        <option value="Youth & Leadership">Youth &amp; Leadership</option>
                        <option value="Conference">Conference</option>
                        <option value="Special Vigil">Special Vigil</option>
                        <option value="General">General</option>
                      </select>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0">
                      <span className="text-[11px] font-bold text-slate-500 uppercase">Status:</span>
                      <select
                        value={eventStatusFilter}
                        onChange={(e) => setEventStatusFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Upcoming">Upcoming</option>
                        <option value="Draft">Drafts Only</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* EVENTS CARDS GRID */}
                {(() => {
                  const filtered = events.filter((ev) => {
                    const matchQuery =
                      !eventSearchQuery.trim() ||
                      ev.title.toLowerCase().includes(eventSearchQuery.toLowerCase()) ||
                      (ev.theme && ev.theme.toLowerCase().includes(eventSearchQuery.toLowerCase())) ||
                      ev.venue.toLowerCase().includes(eventSearchQuery.toLowerCase()) ||
                      (ev.speakers && ev.speakers.some(s => s.fullName.toLowerCase().includes(eventSearchQuery.toLowerCase())));

                    const matchCat = eventCategoryFilter === 'All' || ev.category === eventCategoryFilter;
                    const matchStatus = eventStatusFilter === 'All' || ev.status === eventStatusFilter;

                    return matchQuery && matchCat && matchStatus;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-4">
                        <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto border border-amber-200">
                          <Calendar className="w-8 h-8" />
                        </div>
                        <h3 className="text-base font-bold text-slate-800">No Parish Events Found</h3>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto">
                          No events match your current filter parameters. Try clearing your filters or create a new event.
                        </p>
                        <button
                          type="button"
                          onClick={handleOpenAddEventModal}
                          className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl hover:bg-amber-400 transition cursor-pointer"
                        >
                          + Create First Event
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {filtered.map((ev) => (
                        <div
                          key={ev.id}
                          className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between"
                        >
                          {/* CARD FLYER COVER */}
                          <div className="relative h-56 bg-slate-900 overflow-hidden group">
                            <img
                              src={ev.coverImageUrl || '/event_praise_night.jpg'}
                              alt={ev.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                            <div className="absolute top-3 left-3 flex gap-2 flex-wrap">
                              <span className="px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow">
                                {ev.category}
                              </span>
                              {(ev.isMultiDay || (ev.dailySchedules && ev.dailySchedules.length > 1) || ev.timeString?.includes('Days •')) && (
                                <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow flex items-center space-x-1">
                                  <Calendar className="w-3 h-3" />
                                  <span>{ev.dailySchedules?.length || 3}-Day Program</span>
                                </span>
                              )}
                              {ev.isFeatured && (
                                <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider shadow flex items-center space-x-1">
                                  <Sparkles className="w-3 h-3" />
                                  <span>Featured</span>
                                </span>
                              )}
                            </div>

                            <div className="absolute top-3 right-3">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase backdrop-blur-md border ${ev.status === 'Upcoming'
                                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                                  : ev.status === 'Completed'
                                    ? 'bg-slate-800/80 text-slate-300 border-slate-600'
                                    : ev.status === 'Draft'
                                      ? 'bg-amber-950/90 text-amber-300 border-amber-500/60 shadow-md ring-1 ring-amber-400/40'
                                      : 'bg-red-950/80 text-red-300 border-red-500/40'
                                }`}>
                                {ev.status === 'Draft' ? '📝 Draft (Unpublished)' : ev.status}
                              </span>
                            </div>

                            <div className="absolute bottom-3 left-3 right-3 text-white">
                              <h4 className="text-xl font-black drop-shadow truncate">
                                {ev.title}
                              </h4>
                              {ev.theme && (
                                <p className="text-xs font-semibold text-emerald-300 italic truncate">
                                  "{ev.theme}"
                                </p>
                              )}
                            </div>
                          </div>

                          {/* CARD BODY */}
                          <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                            <div className="space-y-2.5">
                              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                {ev.description || 'No description provided.'}
                              </p>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 pt-2 border-t border-slate-100">
                                <div className="flex items-center space-x-2 text-slate-600 min-w-0">
                                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span className="truncate">{ev.timeString || ev.eventDate}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-slate-600 min-w-0">
                                  <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span className="truncate">{ev.venue}</span>
                                </div>
                              </div>

                              {/* MULTI-DAY BREAKDOWN IF CONFIGURED */}
                              {ev.dailySchedules && ev.dailySchedules.length > 1 && (
                                <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5 mt-2">
                                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-900 flex items-center justify-between">
                                    <span className="flex items-center gap-1">
                                      <Calendar className="w-3 h-3 text-amber-600" />
                                      <span>{ev.dailySchedules.length}-Day Schedule Breakdown</span>
                                    </span>
                                    <span className="text-[9px] bg-amber-200/70 text-amber-950 px-1.5 py-0.5 rounded font-bold">
                                      Daily Times
                                    </span>
                                  </div>
                                  <div className="space-y-1">
                                    {ev.dailySchedules.map((day, dIdx) => (
                                      <div key={dIdx} className="flex items-center justify-between text-[11px] bg-white/70 px-2 py-1 rounded border border-amber-100">
                                        <span className="font-bold text-slate-900 shrink-0">
                                          Day {day.dayNumber} ({day.date}):
                                        </span>
                                        <span className="text-amber-900 font-semibold truncate ml-2 text-right">
                                          {day.timeString} {day.sessionTitle ? `• ${day.sessionTitle}` : ''}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* MINISTERS & GUEST SPEAKERS LIST */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                              <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 uppercase">
                                <span className="font-bold flex items-center space-x-1.5 text-slate-800">
                                  <Users className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Ministers &amp; Guest Speakers</span>
                                </span>
                                <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                  {ev.speakers?.length || 0} Listed
                                </span>
                              </div>

                              {(!ev.speakers || ev.speakers.length === 0) ? (
                                <p className="text-[11px] text-slate-400 italic">
                                  No ministers/speakers allocated yet. Click "Edit" to assign ministers.
                                </p>
                              ) : (
                                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                  {ev.speakers.map((spk, idx) => (
                                    <div
                                      key={spk.id || idx}
                                      className="flex items-center justify-between bg-white p-2 rounded-xl border border-slate-200/80 text-xs shadow-2xs"
                                    >
                                      <div className="flex items-center space-x-2.5 min-w-0">
                                        <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-[10px] shrink-0 overflow-hidden border border-amber-300">
                                          {spk.photoUrl ? (
                                            <img src={spk.photoUrl} alt={spk.fullName} className="w-full h-full object-cover" />
                                          ) : (
                                            <span>{spk.fullName.slice(0, 2).toUpperCase()}</span>
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <span className="font-bold text-slate-900 block truncate">
                                            {spk.fullName}
                                          </span>
                                          <span className="text-[10px] text-slate-500 block truncate">
                                            {spk.ecclesiasticalTitle} &bull; {spk.organization || 'RCCG'}
                                          </span>
                                        </div>
                                      </div>
                                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                                        {spk.ministryRole}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* UNPUBLISHED DRAFT NOTICE & QUICK PUBLISH BANNER */}
                            {ev.status === 'Draft' && (
                              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300/80 flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center space-x-1.5 text-amber-900 font-bold min-w-0">
                                  <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span className="truncate">Unpublished Draft &bull; Hidden from website</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleQuickPublishDraft(ev)}
                                  className="px-2.5 py-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-lg text-[10px] uppercase tracking-wider transition shadow-xs cursor-pointer flex items-center space-x-1 shrink-0"
                                  title="Publish this event live to the parish website"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>Publish Now</span>
                                </button>
                              </div>
                            )}

                            {/* CARD ACTION BUTTONS */}
                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                              <div className="flex items-center space-x-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenGalleryModal(ev)}
                                  className="px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs"
                                  title="Upload and manage high-resolution photos for this event gallery"
                                >
                                  <Camera className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Photos &amp; Gallery</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditEventModal(ev)}
                                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${ev.status === 'Draft'
                                      ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 shadow-xs'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                                    }`}
                                >
                                  <Pencil className="w-3.5 h-3.5 text-amber-600" />
                                  <span>{ev.status === 'Draft' ? 'Resume & Complete Draft' : 'Edit Event'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEvent(ev.id, ev.title)}
                                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                  title="Delete Event"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                                {ev.maxCapacity && ev.maxCapacity > 0 ? (
                                  <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-bold">
                                    Max Capacity: {ev.maxCapacity} Seats
                                  </span>
                                ) : (
                                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                                    <Users className="w-3 h-3 text-emerald-600" />
                                    <span>Open / Unlimited Seating</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* ADD / EDIT PARISH EVENT MODAL */}
            {isEventModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col border border-slate-200">

                  {/* MODAL HEADER */}
                  <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-6 py-4 flex items-center justify-between shrink-0">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center border border-amber-400/30">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold tracking-tight">
                          {editingEvent ? 'Edit Parish Event & Ministers' : 'Create New Parish Event'}
                        </h3>
                        <p className="text-[11px] text-slate-300">
                          Configure cover flyer artwork, venue details, and guest ministers roster.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsEventModalOpen(false)}
                      className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* MODAL FORM BODY */}
                  <form onSubmit={handleSaveEvent} className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">

                    {/* UNSAVED SESSION DRAFT RECOVERY BANNER */}
                    {hasLocalDraft && !editingEvent && (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
                        <div className="flex items-center space-x-2 text-amber-900 font-medium">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <div>
                            <span className="font-bold">Unfinished event draft detected:</span>{' '}
                            <span className="italic">"{localDraftTitle}"</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 shrink-0">
                          <button
                            type="button"
                            onClick={handleRestoreLocalDraft}
                            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs transition cursor-pointer shadow-xs"
                          >
                            Restore Draft
                          </button>
                          <button
                            type="button"
                            onClick={handleDiscardLocalDraft}
                            className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs border border-slate-300 transition cursor-pointer"
                          >
                            Discard
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 1. BASIC DETAILS */}
                    <div className="space-y-4">
                      <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-slate-400 block border-b border-slate-200 pb-1">
                        1. Event Information &amp; Theme
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Event Title *
                          </label>
                          <input
                            type="text"
                            required
                            value={formEventTitle}
                            onChange={(e) => setFormEventTitle(e.target.value)}
                            placeholder="e.g. Annual Praise & Worship Night 2026"
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Theme (Scripture / Subtitle)
                          </label>
                          <input
                            type="text"
                            value={formEventTheme}
                            onChange={(e) => setFormEventTheme(e.target.value)}
                            placeholder="e.g. Sounds of Victory & Divine Exaltation"
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:outline-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Category
                          </label>
                          <select
                            value={formEventCategory}
                            onChange={(e) => setFormEventCategory(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800"
                          >
                            <option value="Praise & Worship">Praise &amp; Worship</option>
                            <option value="Youth & Leadership">Youth &amp; Leadership</option>
                            <option value="Conference">Conference</option>
                            <option value="Special Vigil">Special Vigil</option>
                            <option value="Revival & Healing">Revival &amp; Healing</option>
                            <option value="General">General</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Event Description / Overview
                        </label>
                        <textarea
                          rows={3}
                          value={formEventDescription}
                          onChange={(e) => setFormEventDescription(e.target.value)}
                          placeholder="Write an inviting description of the program, expectations, and instructions for attendees..."
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:outline-amber-500"
                        />
                      </div>
                    </div>

                    {/* 2. COVER FLYER ARTWORK */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                        <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-slate-400">
                          2. Cover Flyer Artwork
                        </span>
                        <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setFormEventCoverImageMode('upload')}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition flex items-center gap-1.5 cursor-pointer ${formEventCoverImageMode === 'upload'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                              }`}
                          >
                            <Upload className="w-3 h-3 text-amber-500" />
                            <span>Upload File</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormEventCoverImageMode('url')}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition flex items-center gap-1.5 cursor-pointer ${formEventCoverImageMode === 'url'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                              }`}
                          >
                            <Link className="w-3 h-3 text-blue-500" />
                            <span>URL / Presets</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                        <div className="sm:col-span-2 space-y-3">
                          {editingEvent && (
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-amber-100/70 border border-amber-300 shadow-2xs">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-800 flex items-center justify-center border border-amber-400/40 shrink-0">
                                  <Camera className="w-4 h-4 text-amber-700" />
                                </div>
                                <div>
                                  <span className="text-xs font-bold text-amber-950 block">Multi-Photo Event Gallery</span>
                                  <span className="text-[11px] text-amber-800/80 block">Upload multiple program photos directly to this event album</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsEventModalOpen(false);
                                  handleOpenGalleryModal(editingEvent);
                                }}
                                className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5 cursor-pointer shrink-0"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                <span>Manage Gallery Photos</span>
                              </button>
                            </div>
                          )}
                          {formEventCoverImageMode === 'upload' ? (
                            <div className="space-y-2">
                              <label className="block text-xs font-bold text-slate-700">
                                Upload Event Flyer / Poster Artwork
                              </label>

                              {/* DROPZONE / FILE PICKER */}
                              <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  const file = e.dataTransfer.files?.[0];
                                  if (file) handleFlyerFileUpload(file);
                                }}
                                className="border-2 border-dashed border-amber-300 hover:border-amber-500 bg-amber-50/40 hover:bg-amber-50/70 rounded-2xl p-4 text-center transition flex flex-col items-center justify-center space-y-2 cursor-pointer group"
                                onClick={() => document.getElementById('eventFlyerFileInput')?.click()}
                              >
                                <input
                                  type="file"
                                  id="eventFlyerFileInput"
                                  accept="image/png,image/jpeg,image/jpg,image/webp"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleFlyerFileUpload(file);
                                  }}
                                />

                                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center group-hover:scale-110 transition">
                                  <Upload className="w-5 h-5" />
                                </div>

                                <div>
                                  <span className="text-xs font-bold text-slate-800 group-hover:text-amber-700 block">
                                    Click to browse or drag &amp; drop event flyer
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    Supports PNG, JPG, JPEG, WEBP (High resolution, up to 10MB)
                                  </span>
                                </div>
                              </div>

                              {/* FILE ATTACHED STATUS BADGE */}
                              {uploadedFlyerFileName && (
                                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                                  <div className="flex items-center gap-2 truncate">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                                    <span className="font-bold truncate">{uploadedFlyerFileName}</span>
                                    {uploadedFlyerFileSize && (
                                      <span className="text-[10px] text-emerald-600 font-mono bg-emerald-100 px-1.5 py-0.5 rounded">
                                        {uploadedFlyerFileSize}
                                      </span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setUploadedFlyerFileName(null);
                                      setUploadedFlyerFileSize(null);
                                      setFormEventCoverImageUrl('/event_praise_night.jpg');
                                    }}
                                    className="text-xs text-rose-600 hover:text-rose-800 font-bold ml-2 cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <label className="block text-xs font-bold text-slate-700">
                                Cover Image / Flyer URL
                              </label>
                              <input
                                type="text"
                                value={formEventCoverImageUrl}
                                onChange={(e) => setFormEventCoverImageUrl(e.target.value)}
                                placeholder="/event_praise_night.jpg or https://..."
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-800 focus:bg-white focus:outline-amber-500"
                              />

                              {/* SAMPLE FLYER PRESET BUTTONS */}
                              <div className="flex flex-wrap gap-2 pt-1">
                                <span className="text-[11px] text-slate-400 font-semibold self-center">Presets:</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFormEventCoverImageUrl('/event_praise_night.jpg');
                                    setUploadedFlyerFileName(null);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 cursor-pointer"
                                >
                                  Praise Night Flyer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFormEventCoverImageUrl('/event_youth_summit.jpg');
                                    setUploadedFlyerFileName(null);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 cursor-pointer"
                                >
                                  Youth Summit Flyer
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* FLYER PREVIEW BOX */}
                        <div className="h-32 sm:h-36 rounded-2xl bg-slate-900 border border-slate-200 overflow-hidden relative shadow-md flex items-center justify-center group">
                          {formEventCoverImageUrl ? (
                            <>
                              <img
                                src={formEventCoverImageUrl}
                                alt="Flyer Preview"
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                              <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-white text-[10px] font-mono">
                                <span className="bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded font-bold">
                                  Preview
                                </span>
                                {formEventCoverImageUrl.startsWith('data:') && (
                                  <span className="bg-emerald-500/80 px-1.5 py-0.5 rounded text-[9px] font-sans font-bold">
                                    Uploaded
                                  </span>
                                )}
                              </div>
                            </>
                          ) : (
                            <div className="flex flex-col items-center justify-center p-3 text-slate-400 space-y-1">
                              <Camera className="w-6 h-6 text-slate-500" />
                              <span className="text-[11px] font-medium">No flyer selected</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 3. DATE, TIME, VENUE & SETTINGS */}
                    {/* 3. DATE, SCHEDULE, VENUE & SETTINGS */}
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-2 gap-2">
                        <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-slate-400">
                          3. Date, Schedule, Venue &amp; Registration
                        </span>

                        {/* DURATION MODE TOGGLE: SINGLE VS MULTI-DAY */}
                        <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => {
                              setFormEventIsMultiDay(false);
                              if (formEventDailySchedules.length > 0 && formEventDailySchedules[0].timeString) {
                                setFormEventTimeString(formEventDailySchedules[0].timeString);
                              }
                            }}
                            className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${!formEventIsMultiDay
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                              }`}
                          >
                            <Calendar className="w-3.5 h-3.5 text-blue-600" />
                            <span>Single-Day Event</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFormEventIsMultiDay(true);
                              setFormEventTimeString(formatMultiDaySummary(formEventDailySchedules));
                            }}
                            className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${formEventIsMultiDay
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                              }`}
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            <span>Multi-Day Program ({formEventDailySchedules.length} Days)</span>
                          </button>
                        </div>
                      </div>

                      {/* MULTI-DAY SCHEDULE BUILDER */}
                      {formEventIsMultiDay ? (
                        <div className="space-y-3 p-4 rounded-2xl bg-amber-50/50 border border-amber-200">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-2.5">
                            <div>
                              <h4 className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-amber-600" />
                                <span>Day-by-Day Event Schedule &amp; Timetable</span>
                              </h4>
                              <p className="text-[11px] text-amber-800 font-medium">
                                Each day of this event can have its dedicated date, specific session time, and title.
                              </p>
                            </div>

                            {/* PRESETS & ADD DAY BUTTON */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => handleSetPresetMultiDay(3)}
                                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition cursor-pointer"
                              >
                                + 3-Day Weekend
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSetPresetMultiDay(2)}
                                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition cursor-pointer"
                              >
                                + 2-Day Program
                              </button>
                              <button
                                type="button"
                                onClick={handleAddDailyScheduleRow}
                                className="px-3 py-1 text-[11px] font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition flex items-center space-x-1 cursor-pointer shadow-xs"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Day</span>
                              </button>
                            </div>
                          </div>

                          {/* DAILY ROWS LIST */}
                          <div className="space-y-3 pt-1">
                            {formEventDailySchedules.map((schedule, sIdx) => (
                              <div
                                key={sIdx}
                                className="p-3.5 rounded-xl bg-white border border-amber-200/90 shadow-2xs space-y-2.5"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                    <span>Day {schedule.dayNumber}</span>
                                  </span>

                                  {formEventDailySchedules.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDailyScheduleRow(sIdx)}
                                      className="text-rose-500 hover:text-rose-700 text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                                      title="Remove this day"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Remove Day</span>
                                    </button>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                      Day {schedule.dayNumber} Date *
                                    </label>
                                    <input
                                      type="date"
                                      required
                                      value={schedule.date}
                                      onChange={(e) => handleDailyScheduleChange(sIdx, 'date', e.target.value)}
                                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-amber-500"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                      Day {schedule.dayNumber} Time / Sessions *
                                    </label>
                                    <input
                                      type="text"
                                      required
                                      value={schedule.timeString}
                                      onChange={(e) => handleDailyScheduleChange(sIdx, 'timeString', e.target.value)}
                                      placeholder="e.g. 6:00 PM GMT or 10:00 AM & 5:00 PM"
                                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-amber-500"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                      Session Theme / Focus (Optional)
                                    </label>
                                    <input
                                      type="text"
                                      value={schedule.sessionTitle || ''}
                                      onChange={(e) => handleDailyScheduleChange(sIdx, 'sessionTitle', e.target.value)}
                                      placeholder="e.g. Revival & Impartation"
                                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-amber-500"
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* DISPLAY TIME SUMMARY PREVIEW */}
                          <div className="p-3 bg-white/80 rounded-xl border border-amber-200/80 space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-slate-700 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-amber-600" />
                                <span>Generated Timetable Summary:</span>
                              </span>
                              <span className="text-[10px] font-mono text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full font-bold">
                                Live Summary
                              </span>
                            </div>
                            <input
                              type="text"
                              value={formEventTimeString}
                              onChange={(e) => setFormEventTimeString(e.target.value)}
                              placeholder="Auto-generated timetable summary..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-900 focus:bg-white"
                            />
                          </div>
                        </div>
                      ) : (
                        /* SINGLE-DAY FORM ROW */
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Event Date (YYYY-MM-DD) *
                            </label>
                            <input
                              type="date"
                              required
                              value={formEventDate}
                              onChange={(e) => {
                                setFormEventDate(e.target.value);
                                if (formEventDailySchedules.length > 0) {
                                  handleDailyScheduleChange(0, 'date', e.target.value);
                                }
                              }}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-amber-500"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Display Time String *
                            </label>
                            <input
                              type="text"
                              required
                              value={formEventTimeString}
                              onChange={(e) => setFormEventTimeString(e.target.value)}
                              placeholder="e.g. Friday, October 24, 2026 • 9:00 PM GMT"
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-amber-500"
                            />
                          </div>
                        </div>
                      )}

                      {/* VENUE AND OPTIONAL SEATING CAPACITY */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Venue / Auditorium *
                          </label>
                          <input
                            type="text"
                            required
                            value={formEventVenue}
                            onChange={(e) => setFormEventVenue(e.target.value)}
                            placeholder="e.g. Main Sanctuary Auditorium, RCCG Glorious Church Parish"
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-amber-500"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-bold text-slate-700">
                              Max Seating Capacity
                            </label>
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              Optional (Leave blank for unlimited)
                            </span>
                          </div>
                          <input
                            type="number"
                            min="1"
                            value={formEventMaxCapacity}
                            onChange={(e) => setFormEventMaxCapacity(e.target.value === '' ? '' : parseInt(e.target.value) || '')}
                            placeholder="Unlimited (leave blank if no capacity limit)"
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-amber-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                          <select
                            value={formEventStatus}
                            onChange={(e) => setFormEventStatus(e.target.value as any)}
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                          >
                            <option value="Upcoming">Upcoming (Active / Published)</option>
                            <option value="Draft">Draft (Unpublished / In Progress)</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>

                        <div className="flex items-center space-x-2.5 pt-5">
                          <input
                            type="checkbox"
                            id="isFeaturedToggle"
                            checked={formEventIsFeatured}
                            onChange={(e) => setFormEventIsFeatured(e.target.checked)}
                            className="w-4 h-4 text-amber-500 rounded border-slate-300"
                          />
                          <label htmlFor="isFeaturedToggle" className="text-xs font-bold text-slate-700 cursor-pointer">
                            Feature on Website
                          </label>
                        </div>

                        <div className="flex items-center space-x-2.5 pt-5">
                          <input
                            type="checkbox"
                            id="regReqToggle"
                            checked={formEventRegistrationRequired}
                            onChange={(e) => setFormEventRegistrationRequired(e.target.checked)}
                            className="w-4 h-4 text-amber-500 rounded border-slate-300"
                          />
                          <label htmlFor="regReqToggle" className="text-xs font-bold text-slate-700 cursor-pointer">
                            Registration Required
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* 4. MINISTERS & GUEST SPEAKERS ROSTER */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                        <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-slate-400">
                          4. Ministers &amp; Keynote Speakers Roster
                        </span>
                        <button
                          type="button"
                          onClick={handleAddSpeakerRow}
                          className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition flex items-center space-x-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Minister / Speaker</span>
                        </button>
                      </div>

                      <div className="space-y-3">
                        {formEventSpeakers.map((spk, idx) => (
                          <div
                            key={idx}
                            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 relative space-y-3"
                          >
                            <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center space-x-1.5">
                                <Users className="w-3.5 h-3.5 text-amber-600" />
                                <span>Speaker #{idx + 1}</span>
                              </span>

                              {formEventSpeakers.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSpeakerRow(idx)}
                                  className="text-rose-500 hover:text-rose-700 text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                              {/* MINISTER HEADSHOT PHOTO PREVIEW & UPLOAD ZONE */}
                              <div className="sm:col-span-1 flex flex-col items-center sm:items-start space-y-2">
                                <label className="block text-[11px] font-bold text-slate-700">
                                  Minister Photo *
                                </label>

                                {/* AVATAR / PREVIEW CONTAINER */}
                                <div
                                  onClick={() => document.getElementById(`speaker-photo-file-${idx}`)?.click()}
                                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-2 border-dashed border-amber-300 hover:border-amber-500 bg-white overflow-hidden relative shadow-xs flex flex-col items-center justify-center cursor-pointer group transition"
                                  title="Click to browse or upload minister headshot"
                                >
                                  {spk.photoUrl ? (
                                    <>
                                      <img
                                        src={spk.photoUrl}
                                        alt={spk.fullName || `Speaker ${idx + 1}`}
                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                      />
                                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-white text-[10px] font-bold">
                                        <Camera className="w-5 h-5 mb-1 text-amber-400" />
                                        <span>Change</span>
                                      </div>
                                      <div className="absolute bottom-1 right-1">
                                        {spk.photoUrl.startsWith('data:') ? (
                                          <span className="bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                                            Uploaded
                                          </span>
                                        ) : (
                                          <span className="bg-black/60 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                                            Preset
                                          </span>
                                        )}
                                      </div>
                                    </>
                                  ) : (
                                    <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400 group-hover:text-amber-600 transition space-y-1">
                                      <Camera className="w-6 h-6 text-slate-400 group-hover:text-amber-500" />
                                      <span className="text-[10px] font-bold">Upload Photo</span>
                                    </div>
                                  )}

                                  <input
                                    type="file"
                                    id={`speaker-photo-file-${idx}`}
                                    accept="image/png,image/jpeg,image/jpg,image/webp"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        if (!file.type.startsWith('image/')) {
                                          showNotification('Please upload a valid image file (.png, .jpg, .jpeg, .webp)', 'error');
                                          return;
                                        }
                                        if (file.size > 10 * 1024 * 1024) {
                                          showNotification('Photo size exceeds 10MB limit', 'error');
                                          return;
                                        }
                                        const reader = new FileReader();
                                        reader.onload = () => {
                                          if (typeof reader.result === 'string') {
                                            handleSpeakerChange(idx, 'photoUrl', reader.result);
                                            showNotification(`Photo for "${spk.fullName || 'Minister'}" uploaded!`, 'success');
                                          }
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    }}
                                  />
                                </div>

                                {/* UPLOAD & CLEAR ACTIONS */}
                                <div className="w-full space-y-1">
                                  <button
                                    type="button"
                                    onClick={() => document.getElementById(`speaker-photo-file-${idx}`)?.click()}
                                    className="w-full py-1.5 px-2 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] rounded-lg transition flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <Upload className="w-3 h-3 text-amber-700" />
                                    <span>{spk.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                                  </button>

                                  {spk.photoUrl && (
                                    <button
                                      type="button"
                                      onClick={() => handleSpeakerChange(idx, 'photoUrl', '')}
                                      className="w-full py-1 text-slate-500 hover:text-rose-600 font-semibold text-[10px] transition text-center cursor-pointer"
                                    >
                                      Clear Photo
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* MINISTER DETAILS (TITLE, NAME, ROLE, ORG, PRESETS, BIO) */}
                              <div className="sm:col-span-3 space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                      Ecclesiastical Title
                                    </label>
                                    <select
                                      value={spk.ecclesiasticalTitle}
                                      onChange={(e) => handleSpeakerChange(idx, 'ecclesiasticalTitle', e.target.value)}
                                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-amber-500"
                                    >
                                      <option value="Pastor">Pastor</option>
                                      <option value="Pastor (Dr.)">Pastor (Dr.)</option>
                                      <option value="Minister">Minister</option>
                                      <option value="Evangelist">Evangelist</option>
                                      <option value="Deacon">Deacon</option>
                                      <option value="Deaconess">Deaconess</option>
                                      <option value="Sister">Sister</option>
                                      <option value="Brother">Brother</option>
                                    </select>
                                  </div>

                                  <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                      Full Name *
                                    </label>
                                    <input
                                      type="text"
                                      required
                                      value={spk.fullName}
                                      onChange={(e) => handleSpeakerChange(idx, 'fullName', e.target.value)}
                                      placeholder="e.g. Pastor (Dr.) Taiwo Adetunji"
                                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-amber-500"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                      Ministry Role
                                    </label>
                                    <input
                                      type="text"
                                      value={spk.ministryRole}
                                      onChange={(e) => handleSpeakerChange(idx, 'ministryRole', e.target.value)}
                                      placeholder="e.g. Keynote Speaker / Host Pastor"
                                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:bg-white focus:outline-amber-500"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                      Church / Organization
                                    </label>
                                    <input
                                      type="text"
                                      value={spk.organization || ''}
                                      onChange={(e) => handleSpeakerChange(idx, 'organization', e.target.value)}
                                      placeholder="e.g. RCCG Worldwide"
                                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:bg-white focus:outline-amber-500"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                      Photo URL / Presets
                                    </label>
                                    <input
                                      type="text"
                                      value={spk.photoUrl?.startsWith('data:') ? 'Uploaded Image File (Base64)' : (spk.photoUrl || '')}
                                      onChange={(e) => handleSpeakerChange(idx, 'photoUrl', e.target.value)}
                                      placeholder="/dr_taiwo_adetunji.jpg"
                                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:bg-white focus:outline-amber-500"
                                    />
                                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                      <span className="text-[10px] text-slate-500 font-bold">Presets:</span>
                                      <button
                                        type="button"
                                        onClick={() => handleSpeakerChange(idx, 'photoUrl', '/adeboye-enoch-jpeg.webp')}
                                        className="text-[10px] text-amber-800 bg-amber-100 hover:bg-amber-200 px-1.5 py-0.5 rounded font-bold cursor-pointer"
                                      >
                                        Adeboye
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSpeakerChange(idx, 'photoUrl', '/dr_taiwo_adetunji.jpg')}
                                        className="text-[10px] text-amber-800 bg-amber-100 hover:bg-amber-200 px-1.5 py-0.5 rounded font-bold cursor-pointer"
                                      >
                                        Dr. Taiwo
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSpeakerChange(idx, 'photoUrl', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300')}
                                        className="text-[10px] text-slate-700 bg-slate-200 hover:bg-slate-300 px-1.5 py-0.5 rounded font-bold cursor-pointer"
                                      >
                                        Minister David
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                    Short Biography / Ministration Focus
                                  </label>
                                  <input
                                    type="text"
                                    value={spk.shortBio || ''}
                                    onChange={(e) => handleSpeakerChange(idx, 'shortBio', e.target.value)}
                                    placeholder="Brief background or ministry calling note..."
                                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:bg-white focus:outline-amber-500"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* MODAL ACTIONS FOOTER */}
                    <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center space-x-2 text-xs text-slate-500">
                        <span className={`inline-block w-2.5 h-2.5 rounded-full ${formEventStatus === 'Draft'
                            ? 'bg-amber-400 animate-pulse'
                            : 'bg-emerald-500'
                          }`} />
                        <span className="font-semibold text-slate-700">
                          {editingEvent
                            ? (editingEvent.status === 'Draft' ? 'Editing Draft Event' : 'Editing Published Event')
                            : formEventStatus === 'Draft' ? 'New Event (Draft Mode)' : 'New Parish Event'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2.5 w-full sm:w-auto justify-end">
                        <button
                          type="button"
                          onClick={() => setIsEventModalOpen(false)}
                          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleSaveEvent(e, true)}
                          className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center space-x-1.5 transition shadow-xs cursor-pointer"
                          title="Save this event as a draft to complete or publish later"
                        >
                          <FileText className="w-3.5 h-3.5 text-amber-600" />
                          <span>{editingEvent && editingEvent.status === 'Draft' ? 'Update Draft' : 'Save as Draft'}</span>
                        </button>

                        <button
                          type="submit"
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md transition flex items-center space-x-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{editingEvent && editingEvent.status !== 'Draft' ? 'Update Event & Speakers' : 'Publish Parish Event'}</span>
                        </button>
                      </div>
                    </div>
                  </form>

                </div>
              </div>
            )}

            {/* EVENT PHOTO GALLERY MANAGER MODAL */}
            {isGalleryModalOpen && galleryModalEvent && (
              <EventGalleryManagerModal
                isOpen={isGalleryModalOpen}
                eventId={galleryModalEvent.id}
                eventTitle={galleryModalEvent.title}
                eventDate={galleryModalEvent.eventDate}
                initialCoverUrl={galleryModalEvent.coverImageUrl}
                onClose={handleCloseGalleryModal}
                onCoverUpdated={handleCoverPhotoUpdated}
                onPhotosChanged={(count) => {
                  setEvents((prev) =>
                    prev.map((e) => (e.id === galleryModalEvent.id ? { ...e, photoCount: count } : e))
                  );
                }}
              />
            )}

            {/* DEDICATED PARISH MEMBERSHIP TAB */}
            {activeTab === 'membership' && (
              <div className="space-y-6">
                {/* MEMBERSHIP HEADER CARD */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                      <UserCheck className="w-6 h-6 text-emerald-600" />
                      <span>Parish Membership Portal</span>
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">
                      Comprehensive directory, online member enrollment, birthday celebrants, and bulk workforce spreadsheet uploads.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setMembershipSubTab('registration')}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>New Member Registration</span>
                    </button>
                    <button
                      onClick={() => setMembershipSubTab('workforce-upload')}
                      className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center space-x-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Bulk Upload Members</span>
                    </button>
                  </div>
                </div>

                {/* MEMBERSHIP TABS BAR */}
                <div className="flex space-x-2 border-b border-slate-200 pb-2 overflow-x-auto">
                  <button
                    onClick={() => setMembershipSubTab('directory')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${membershipSubTab === 'directory' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Parish Member Directory ({members.length})</span>
                  </button>

                  <button
                    onClick={() => setMembershipSubTab('birthdays')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${membershipSubTab === 'birthdays' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <Gift className="w-4 h-4 text-amber-300 animate-pulse" />
                    <span>Birthdays ({members.filter(m => m.dobMonth === selectedBirthdayMonth).length})</span>
                  </button>

                  <button
                    onClick={() => setMembershipSubTab('workforce-upload')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${membershipSubTab === 'workforce-upload' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Workforce Uploads ({workerRegistrations.length})</span>
                  </button>
                </div>

                {/* SUB-TAB 1: PARISH MEMBER DIRECTORY */}
                {membershipSubTab === 'directory' && (
                  <div className="space-y-6">
                    {/* MEMBER STATISTICS SUMMARY CARDS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                          <Users className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-2xl font-black text-slate-900">{members.length}</div>
                          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Members</div>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center flex-shrink-0">
                          <UserCheck className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-2xl font-black text-slate-900">{members.filter(m => m.role === 'Workforce' || m.role === 'Minister').length}</div>
                          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Workforce &amp; Ministers</div>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                          <Sparkles className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-2xl font-black text-slate-900">{members.filter(m => m.membershipStatus === 'New Convert').length}</div>
                          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">New Converts</div>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-2xl font-black text-slate-900">{members.filter(m => m.membershipStatus === 'First Timer').length}</div>
                          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">First Timers</div>
                        </div>
                      </div>
                    </div>

                    {/* SEARCH & FILTERS BAR */}
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
                      <div className="relative w-full sm:w-80">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          placeholder="Search member name, phone, email..."
                          value={memberSearchQuery}
                          onChange={(e) => setMemberSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center space-x-2 w-full sm:w-auto overflow-x-auto">
                        <select
                          value={memberStatusFilter}
                          onChange={(e) => setMemberStatusFilter(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        >
                          <option value="All">All Membership Status</option>
                          <option value="Full Member">Full Member</option>
                          <option value="New Convert">New Convert</option>
                          <option value="First Timer">First Timer</option>
                          <option value="Under Follow-up">Under Follow-up</option>
                        </select>

                        <button
                          onClick={() => handleDownloadCSVTemplate()}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 transition flex items-center space-x-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-slate-600" />
                          <span>Export CSV Template</span>
                        </button>
                      </div>
                    </div>

                    {/* MEMBERS DATA TABLE */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                              <th className="py-3.5 px-4">Member Name</th>
                              <th className="py-3.5 px-4">Contact Details</th>
                              <th className="py-3.5 px-4">Status &amp; Role</th>
                              <th className="py-3.5 px-4">Department</th>
                              <th className="py-3.5 px-4">Birthday</th>
                              <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs font-medium">
                            {members
                              .filter(m => {
                                const matchSearch = memberSearchQuery === '' ||
                                  m.fullName.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
                                  m.whatsappNumber.includes(memberSearchQuery) ||
                                  m.email.toLowerCase().includes(memberSearchQuery.toLowerCase());
                                const matchStatus = memberStatusFilter === 'All' || m.membershipStatus === memberStatusFilter;
                                return matchSearch && matchStatus;
                              })
                              .map((member) => (
                                <tr key={member.id} className="hover:bg-slate-50/80 transition">
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center space-x-3">
                                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center text-xs flex-shrink-0">
                                        {member.firstname.charAt(0)}{member.surname.charAt(0)}
                                      </div>
                                      <div>
                                        <div className="font-bold text-slate-900">{member.fullName}</div>
                                        <div className="text-[10px] text-slate-400 font-mono">{member.gender} • Joined {member.dateJoined}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="text-slate-800 font-mono text-[11px]">{member.whatsappNumber}</div>
                                    <div className="text-[10px] text-slate-500 truncate">{member.email}</div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="flex flex-col gap-1 items-start">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${member.membershipStatus === 'Full Member' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                                          member.membershipStatus === 'New Convert' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                            'bg-purple-100 text-purple-800 border border-purple-200'
                                        }`}>
                                        {member.membershipStatus}
                                      </span>
                                      <span className="text-[10px] font-mono text-slate-500 font-semibold uppercase">{member.role}</span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    {member.assignedDepartment ? (
                                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px] font-medium border border-slate-200">
                                        {member.assignedDepartment}
                                      </span>
                                    ) : (
                                      <span className="text-slate-400 italic text-[11px]">Unassigned</span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 font-bold text-slate-700">
                                    🎂 {member.dobMonth} {member.dobDay}
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    <div className="flex items-center justify-end space-x-1">
                                      <button
                                        onClick={() => setRoleAssignModalMember(member)}
                                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                        title="Assign Department / Role"
                                      >
                                        <Sliders className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleOpenResendModal(member)}
                                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                        title="Edit Email & Resend Welcome"
                                      >
                                        <Mail className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteMember(member.id)}
                                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                        title="Delete Member"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: MEMBER REGISTRATION */}
                {membershipSubTab === 'registration' && (
                  <div className="space-y-6">
                  </div>
                )}

                {/* SUB-TAB 3: BIRTHDAYS & CELEBRANTS */}
                {membershipSubTab === 'birthdays' && (
                  <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                          <Gift className="w-5 h-5 text-amber-500" />
                          <span>Monthly Birthday Celebrants</span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Send birthday goodwill messages and pastoral blessings to celebrants.
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <label className="text-xs font-bold text-slate-600">Select Month:</label>
                        <select
                          value={selectedBirthdayMonth}
                          onChange={(e) => setSelectedBirthdayMonth(e.target.value)}
                          className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        >
                          {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* CELEBRANTS GRID */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {members
                        .filter(m => m.dobMonth === selectedBirthdayMonth)
                        .map((m) => (
                          <div key={m.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between hover:border-emerald-300 transition">
                            <div className="flex items-center space-x-3">
                              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 font-black flex items-center justify-center text-sm shadow-inner flex-shrink-0">
                                🎂
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 text-sm">{m.fullName}</div>
                                <div className="text-xs font-semibold text-emerald-700 mt-0.5">🎂 {m.dobMonth} {m.dobDay}</div>
                                <div className="text-[10px] text-slate-400">{m.assignedDepartment || 'Parish Member'}</div>
                              </div>
                            </div>

                            <a
                              href={`https://wa.me/${m.whatsappNumber.replace(/[^0-9]/g, '')}?text=Happy%20Birthday%20${encodeURIComponent(m.firstname)}!%20May%20God's%20grace%20and%20blessings%20multiply%20in%20your%20new%20age!%20-%20From%20${encodeURIComponent(org.parishName)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl border border-emerald-200 transition flex items-center space-x-1 text-xs font-bold cursor-pointer"
                              title="Send Birthday Wish via WhatsApp"
                            >
                              <Send className="w-4 h-4" />
                              <span className="hidden sm:inline">Wish</span>
                            </a>
                          </div>
                        ))}
                      {members.filter(m => m.dobMonth === selectedBirthdayMonth).length === 0 && (
                        <div className="col-span-full bg-white p-8 rounded-2xl shadow-xs border border-slate-200 text-center text-slate-500 text-sm font-medium">
                          No birthday celebrants recorded for <strong>{selectedBirthdayMonth}</strong>.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SUB-TAB 4: WORKFORCE UPLOADS */}
                {membershipSubTab === 'workforce-upload' && (
                  <div className="space-y-6">
                    {/* FILE UPLOAD CARD */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                            <span>Bulk Member Spreadsheet Upload</span>
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Import member lists directly from Excel or CSV files into the parish database.
                          </p>
                        </div>
                        <button
                          onClick={() => handleDownloadCSVTemplate()}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition flex items-center space-x-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-slate-600" />
                          <span>Download Sample CSV</span>
                        </button>
                      </div>

                      <input
                        type="file"
                        id="member-bulk-upload-input"
                        accept=".csv,.xlsx,.xls"
                        className="hidden"
                        onChange={handleFileSelectForMemberUpload}
                      />

                      <div
                        className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-8 text-center bg-slate-50/50 hover:bg-emerald-50/20 transition cursor-pointer group"
                        onClick={() => document.getElementById('member-bulk-upload-input')?.click()}
                      >
                        <Upload className="w-10 h-10 text-slate-400 group-hover:text-emerald-600 mx-auto transition mb-2" />
                        <h4 className="text-sm font-bold text-slate-800">
                          {bulkFileName ? `Selected File: ${bulkFileName}` : 'Click to Select Excel / CSV File'}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">Supports .xlsx, .xls, .csv format files</p>

                        {parsedPreviewMembers.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col items-center gap-2">
                            <span className="text-xs font-bold text-emerald-700">
                              ✓ {parsedPreviewMembers.length} member records parsed and ready for import!
                            </span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleProcessMemberBatchImport(); }}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition"
                            >
                              Confirm &amp; Import {parsedPreviewMembers.length} Members into Directory
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* WORKFORCE APPLICATIONS LIST */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                        <h3 className="text-sm font-bold text-slate-900">Workforce Training &amp; Applications ({workerRegistrations.length})</h3>
                      </div>
                      <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                              <th className="py-3.5 px-4">Applicant Name</th>
                              <th className="py-3.5 px-4">Phone / Email</th>
                              <th className="py-3.5 px-4">Preferred Dept</th>
                              <th className="py-3.5 px-4">Current Stage</th>
                              <th className="py-3.5 px-4">Certificates</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs font-medium">
                            {workerRegistrations.map((worker) => (
                              <tr key={worker.id} className="hover:bg-slate-50/80 transition">
                                <td className="py-3.5 px-4 font-bold text-slate-900">{worker.fullName}</td>
                                <td className="py-3.5 px-4 font-mono text-slate-700">{worker.phone}</td>
                                <td className="py-3.5 px-4">
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px] font-bold border border-slate-200">
                                    {worker.preferredDepartment}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                                    {worker.currentStage}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                                  {worker.certificates?.baptismCertName ? '✓ Baptismal' : 'No Cert'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* USER MANAGEMENT & ACCESS CONTROL TAB */}
            {activeTab === 'users' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">
                      {currentUser?.role === 'HOD'
                        ? `My Department Personnel (${getHodDepartment(currentUser)})`
                        : "User Management & System Access Roles"}
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">
                      {currentUser?.role === 'HOD'
                        ? (getHodDepartment(currentUser) === 'Follow-up & Welfare'
                          ? `View personnel directory for ${getHodDepartment(currentUser)}.`
                          : `View personnel directory for ${getHodDepartment(currentUser)} and assign members to monthly service duty rosters.`)
                        : "Manage portal access credentials, departmental access roles, and monthly service duty rosters."}
                    </p>
                  </div>
                </div>

                {/* SUB-TAB NAVIGATION */}
                <div className="flex space-x-2 border-b border-slate-200 pb-2 overflow-x-auto">
                  {currentUser?.role === 'HOD' ? (
                    <>
                      <button
                        onClick={() => setUserSubTab('portal-users')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${userSubTab === 'portal-users' || getHodDepartment(currentUser) === 'Follow-up & Welfare' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <Users className="w-4 h-4" />
                        <span>Department Members ({members.filter(m => m.assignedDepartment === getHodDepartment(currentUser)).length})</span>
                      </button>

                      {getHodDepartment(currentUser) !== 'Follow-up & Welfare' && (
                        <button
                          onClick={() => setUserSubTab('assignment')}
                          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${userSubTab === 'assignment' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                            }`}
                        >
                          <Calendar className="w-4 h-4" />
                          <span>Assignment (Duty Roster)</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setUserSubTab('portal-users')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${userSubTab === 'portal-users' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <Users className="w-4 h-4" />
                        <span>Members ({members.length})</span>
                      </button>

                      <button
                        onClick={() => setUserSubTab('ministers')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${userSubTab === 'ministers' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Ministers Directory ({ministers.length})</span>
                      </button>

                      <button
                        onClick={() => setUserSubTab('role-assignment')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${userSubTab === 'role-assignment' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <Shield className="w-4 h-4" />
                        <span>User & Access Governance</span>
                      </button>

                      <button
                        onClick={() => setUserSubTab('workers-registration')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${userSubTab === 'workers-registration' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Workers Registration ({workerRegistrations.length})</span>
                      </button>

                      <button
                        onClick={() => setUserSubTab('assignment')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${userSubTab === 'assignment' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <Calendar className="w-4 h-4" />
                        <span>Duty Assignments (All Depts)</span>
                      </button>
                    </>
                  )}
                </div>

                {/* SUB-PANEL 1: MEMBERS & DEPARTMENT LEADERSHIP */}
                {userSubTab === 'portal-users' && (
                  <div className="space-y-6">
                    {uploadSuccessBanner && (
                      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-bold flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        <span>{uploadSuccessBanner}</span>
                      </div>
                    )}

                    {currentUser?.role === 'HOD' ? (
                      /* HOD DEDICATED DEPARTMENT PERSONNEL DIRECTORY */
                      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                          <div>
                            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                              <Users className="w-5 h-5 text-rccg-blue" />
                              <span>Department Personnel Directory ({members.filter(m => m.assignedDepartment === getHodDepartment(currentUser)).length})</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Active workforce members assigned to <strong>{getHodDepartment(currentUser)}</strong>.
                            </p>
                          </div>
                          <div className="relative w-full sm:w-72">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                              type="text"
                              placeholder="Search department members..."
                              value={memberSearchQuery}
                              onChange={(e) => setMemberSearchQuery(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:border-rccg-blue"
                            />
                          </div>
                        </div>

                        {(() => {
                          const hodDept = getHodDepartment(currentUser);
                          const deptMembersList = members
                            .filter(m => m.assignedDepartment === hodDept)
                            .filter(m => m.fullName.toLowerCase().includes(memberSearchQuery.toLowerCase()) || m.whatsappNumber.includes(memberSearchQuery));

                          if (deptMembersList.length === 0) {
                            return (
                              <div className="p-10 text-center bg-slate-50/80 rounded-2xl border border-dashed border-slate-200 space-y-3">
                                <Users className="w-12 h-12 text-slate-300 mx-auto" />
                                <div className="text-sm font-bold text-slate-700">No personnel currently assigned to {hodDept}</div>
                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                  Workers assigned to your department by System Admin or Pastor will automatically appear here for monthly duty roster assignments.
                                </p>
                              </div>
                            );
                          }

                          return (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs text-slate-600">
                                <thead className="bg-slate-50 text-slate-700 uppercase font-bold">
                                  <tr>
                                    <th className="py-3.5 px-4">Member Name</th>
                                    <th className="py-3.5 px-4">Whatsapp</th>
                                    <th className="py-3.5 px-4">Home Address</th>
                                    <th className="py-3.5 px-4">Birthday</th>
                                    <th className="py-3.5 px-4">Role & Dept</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {deptMembersList.map((member) => (
                                    <tr key={member.id} className="hover:bg-slate-50/80 transition">
                                      <td className="py-3.5 px-4 font-bold text-slate-900">
                                        <div className="flex items-center space-x-2.5">
                                          <div className="w-8 h-8 rounded-full bg-rccg-blue/10 text-rccg-blue flex items-center justify-center font-bold text-xs flex-shrink-0">
                                            {member.firstname.charAt(0)}{member.surname.charAt(0)}
                                          </div>
                                          <div>
                                            <div>{member.surname}, {member.firstname}</div>
                                            <div className="text-[10px] text-slate-400 font-mono">{member.email || 'No email provided'}</div>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="py-3.5 px-4 font-mono font-bold text-rccg-blue">{member.whatsappNumber}</td>
                                      <td className="py-3.5 px-4">{member.homeAddress || 'N/A'}</td>
                                      <td className="py-3.5 px-4 font-bold text-slate-700">🎂 {member.dobMonth} {member.dobDay}</td>
                                      <td className="py-3.5 px-4">
                                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-blue-100 text-blue-800">
                                          {member.assignedDepartment}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      /* SYSTEM ADMIN / PASTOR PARISH-WIDE VIEW WITH REGISTRATION FORMS */
                      <>
                        {/* SHAREABLE MEMBER REGISTRATION LINK BANNER */}
                        <div className="bg-gradient-to-r from-rccg-blue via-rccg-navy to-purple-950 p-5 rounded-2xl text-white shadow-md space-y-3">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                            <div>
                              <h3 className="text-sm font-bold flex items-center gap-2">
                                <Share2 className="w-4 h-4 text-emerald-300" />
                                <span>Shareable Member Registration Link</span>
                              </h3>
                              <p className="text-xs text-blue-100 mt-0.5">Share this link with members or post on WhatsApp groups for parish self-registration.</p>
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const shareableUrl = `${window.location.origin}${window.location.pathname}?register=member`;
                                  navigator.clipboard.writeText(shareableUrl);
                                  setUploadSuccessBanner("Shareable registration link copied to clipboard! You can now paste it into WhatsApp groups.");
                                  setTimeout(() => setUploadSuccessBanner(null), 6000);
                                }}
                                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy WhatsApp Link</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setShowPublicMemberForm(true)}
                                className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Preview Public Form</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* INNER SUB-TABS: Members vs Department & Leadership */}
                        <div className="flex space-x-2 bg-slate-100 p-1.5 rounded-2xl w-max border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setMembersInnerTab('members-list')}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${membersInnerTab === 'members-list'
                                ? 'bg-rccg-blue text-white shadow'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                              }`}
                          >
                            <UserPlus className="w-4 h-4" />
                            <span>Members</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setMembersInnerTab('dept-leadership')}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${membersInnerTab === 'dept-leadership'
                                ? 'bg-rccg-blue text-white shadow'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                              }`}
                          >
                            <Sliders className="w-4 h-4" />
                            <span>Department & Leadership</span>
                          </button>
                        </div>

                        {/* TAB 1: MEMBERS */}
                        {membersInnerTab === 'members-list' && (
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Left Column Forms */}
                            <div className="space-y-6">
                              {/* SINGLE MEMBER REGISTRATION FORM */}
                              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                                <div className="border-b border-slate-100 pb-3">
                                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                                    <UserPlus className="w-5 h-5 text-rccg-blue" />
                                    <span>Register New Parishioner</span>
                                  </h3>
                                  <p className="text-xs text-slate-500 mt-0.5">Register individual member details into parish database.</p>
                                </div>

                                <form onSubmit={handleRegisterSingleMember} className="space-y-4">
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs font-bold text-slate-700 mb-1">Surname *</label>
                                      <input
                                        type="text"
                                        required
                                        value={regSurname}
                                        onChange={(e) => setRegSurname(e.target.value)}
                                        placeholder="e.g. Okon"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-xs font-bold text-slate-700 mb-1">Firstname *</label>
                                      <input
                                        type="text"
                                        required
                                        value={regFirstname}
                                        onChange={(e) => setRegFirstname(e.target.value)}
                                        placeholder="e.g. Emmanuel"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Whatsapp Number *</label>
                                    <input
                                      type="tel"
                                      required
                                      value={regWhatsapp}
                                      onChange={(e) => setRegWhatsapp(e.target.value)}
                                      placeholder="e.g. +2348031112233"
                                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                                    <input
                                      type="email"
                                      value={regEmail}
                                      onChange={(e) => setRegEmail(e.target.value)}
                                      placeholder="name@example.com"
                                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-medium"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Home Address</label>
                                    <input
                                      type="text"
                                      value={regAddress}
                                      onChange={(e) => setRegAddress(e.target.value)}
                                      placeholder="12 Allen Avenue, Ikeja, Lagos"
                                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-medium"
                                    />
                                  </div>

                                  {/* DATE OF BIRTH */}
                                  <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-2">
                                    <label className="block text-xs font-bold text-rccg-blue flex items-center gap-1">
                                      <span>🎂 Date of Birth (Day & Month)</span>
                                    </label>
                                    <p className="text-[11px] text-slate-500 font-medium">Used to send automated birthday greetings & announcements.</p>
                                    <div className="grid grid-cols-2 gap-3">
                                      <div>
                                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Day</label>
                                        <select
                                          value={regDobDay}
                                          onChange={(e) => setRegDobDay(parseInt(e.target.value) || 1)}
                                          className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-800"
                                        >
                                          {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                                            <option key={day} value={day}>{day}</option>
                                          ))}
                                        </select>
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Month</label>
                                        <select
                                          value={regDobMonth}
                                          onChange={(e) => setRegDobMonth(e.target.value)}
                                          className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-800"
                                        >
                                          {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                                            <option key={m} value={m}>{m}</option>
                                          ))}
                                        </select>
                                      </div>
                                    </div>
                                  </div>

                                  {/* PROFILE PHOTO UPLOAD */}
                                  <div className="flex items-center space-x-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                                    <div className="w-12 h-12 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0 border border-slate-300">
                                      {regProfileImageUrl ? (
                                        <img src={regProfileImageUrl} alt="Preview" className="w-full h-full object-cover" />
                                      ) : (
                                        <User className="w-6 h-6 text-slate-400" />
                                      )}
                                    </div>
                                    <div className="flex-1">
                                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Profile Photo (Optional)</label>
                                      <label className="px-3 py-1.5 rounded-lg bg-rccg-blue text-white text-xs font-bold hover:bg-rccg-navy transition cursor-pointer inline-flex items-center space-x-1">
                                        <Camera className="w-3.5 h-3.5" />
                                        <span>{regProfileImageUrl ? 'Change Image' : 'Upload Image'}</span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const reader = new FileReader();
                                              reader.onloadend = () => {
                                                setRegProfileImageUrl(reader.result as string);
                                              };
                                              reader.readAsDataURL(file);
                                            }
                                          }}
                                        />
                                      </label>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                                      <select
                                        value={regGender}
                                        onChange={(e) => setRegGender(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                                      >
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-xs font-bold text-slate-700 mb-1">Marital Status</label>
                                      <select
                                        value={regMaritalStatus}
                                        onChange={(e) => setRegMaritalStatus(e.target.value as any)}
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                                      >
                                        <option value="Single">Single</option>
                                        <option value="Married">Married</option>
                                        <option value="Engaged">Engaged</option>
                                        <option value="Widowed">Widowed</option>
                                        <option value="Divorced">Divorced</option>
                                      </select>
                                    </div>
                                  </div>

                                  <button
                                    type="submit"
                                    className="w-full py-3 bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
                                  >
                                    <UserPlus className="w-4 h-4" />
                                    <span>Save Member Profile</span>
                                  </button>
                                </form>
                              </div>
                            </div>

                            {/* Right Column Directories */}
                            <div className="lg:col-span-2 space-y-6">
                              {/* BULK MEMBER IMPORT */}
                              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
                                  <div>
                                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                                      <Upload className="w-5 h-5 text-rccg-blue" />
                                      <span>Bulk Member CSV / Excel Import</span>
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">Upload member roster files with Surname, Firstname, Whatsapp & DOB.</p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={handleDownloadCSVTemplate}
                                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition flex items-center space-x-1.5 cursor-pointer w-max"
                                  >
                                    <Download className="w-3.5 h-3.5 text-rccg-blue" />
                                    <span>CSV Template</span>
                                  </button>
                                </div>

                                {/* DROPZONE */}
                                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-slate-50 transition relative">
                                  <input
                                    type="file"
                                    accept=".csv,.xlsx,.xls"
                                    onChange={handleFileSelectForMemberUpload}
                                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                  />
                                  <div className="flex flex-col items-center justify-center space-y-2">
                                    <FileSpreadsheet className="w-7 h-7 text-rccg-blue" />
                                    <div className="text-xs font-bold text-slate-800">
                                      {bulkFileName ? `Selected: ${bulkFileName}` : 'Drag & Drop Member Spreadsheet Here'}
                                    </div>
                                    <p className="text-[11px] text-slate-500">Or click to select CSV file from your computer</p>
                                  </div>
                                </div>

                                {parsedPreviewMembers.length > 0 && (
                                  <div className="space-y-3 pt-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-slate-800">
                                        Parsed Preview ({parsedPreviewMembers.length} records ready)
                                      </span>
                                      <button
                                        type="button"
                                        onClick={handleProcessMemberBatchImport}
                                        className="px-4 py-2 rounded-xl bg-rccg-green hover:bg-emerald-700 text-white text-xs font-bold shadow transition cursor-pointer"
                                      >
                                        Confirm Batch Import
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* REGISTERED PARISH MEMBERS DIRECTORY TABLE */}
                              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                  <h3 className="text-base font-bold text-slate-900">Registered Parish Members ({members.length})</h3>
                                  <div className="relative w-full sm:w-64">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                                    <input
                                      type="text"
                                      placeholder="Search by surname or whatsapp..."
                                      value={memberSearchQuery}
                                      onChange={(e) => setMemberSearchQuery(e.target.value)}
                                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:border-rccg-blue"
                                    />
                                  </div>
                                </div>

                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs text-slate-600">
                                    <thead className="bg-slate-50 text-slate-700 uppercase font-bold">
                                      <tr>
                                        <th className="py-3 px-4">Member Name</th>
                                        <th className="py-3 px-4">Whatsapp</th>
                                        <th className="py-3 px-4">Home Address</th>
                                        <th className="py-3 px-4">Birthday</th>
                                        <th className="py-3 px-4">Role & Dept</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {members
                                        .filter(m => m.fullName.toLowerCase().includes(memberSearchQuery.toLowerCase()) || m.whatsappNumber.includes(memberSearchQuery))
                                        .map((m) => (
                                          <tr key={m.id} className="hover:bg-slate-50">
                                            <td className="py-3 px-4 font-bold text-slate-900">
                                              <div className="flex items-center space-x-2.5">
                                                <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 overflow-hidden flex items-center justify-center shrink-0 text-rccg-blue font-bold text-xs">
                                                  {m.profileImageUrl ? (
                                                    <img src={m.profileImageUrl} alt={m.fullName} className="w-full h-full object-cover" />
                                                  ) : (
                                                    <span>{m.surname[0]}{m.firstname[0]}</span>
                                                  )}
                                                </div>
                                                <div>
                                                  <div>{m.surname}, {m.firstname}</div>
                                                  <div className="text-[11px] text-slate-400 font-normal flex items-center gap-1.5">
                                                    <span>{m.email}</span>
                                                    {m.maritalStatus && (
                                                      <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-slate-200">
                                                        {m.maritalStatus}
                                                      </span>
                                                    )}
                                                  </div>
                                                </div>
                                              </div>
                                            </td>
                                            <td className="py-3 px-4 font-mono font-bold text-rccg-blue">{m.whatsappNumber}</td>
                                            <td className="py-3 px-4 text-slate-600">{m.homeAddress}</td>
                                            <td className="py-3 px-4">
                                              <span className="bg-blue-50 text-rccg-blue font-bold px-2 py-0.5 rounded text-[11px]">
                                                🎂 {m.dobMonth} {m.dobDay}
                                              </span>
                                            </td>
                                            <td className="py-3 px-4">
                                              <div className="font-bold text-slate-800">{m.role}</div>
                                              <div className="text-[11px] text-slate-500">{m.assignedDepartment || 'No Dept'}</div>
                                            </td>
                                          </tr>
                                        ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>

                              {/* Registered Portal Users List */}
                              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="p-6 border-b border-slate-100">
                                  <h3 className="text-base font-bold text-slate-900">Parish Portal System Users ({users.length})</h3>
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-sm text-slate-600">
                                    <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-bold tracking-wider">
                                      <tr>
                                        <th className="py-3.5 px-6">User & Role</th>
                                        <th className="py-3.5 px-6">Contact</th>
                                        <th className="py-3.5 px-6">Must Change Password</th>
                                        <th className="py-3.5 px-6">Status</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {users.map((u) => (
                                        <tr key={u.id} className="hover:bg-slate-50/80">
                                          <td className="py-4 px-6 font-medium text-slate-900">
                                            <div>{u.fullName}</div>
                                            <span className="text-xs text-slate-400 font-normal">{u.role}</span>
                                          </td>
                                          <td className="py-4 px-6 text-xs text-slate-500">
                                            <div>{u.email}</div>
                                            <div>{u.phone}</div>
                                          </td>
                                          <td className="py-4 px-6">
                                            {u.mustChangePassword ? (
                                              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center w-max space-x-1">
                                                <Lock className="w-3 h-3" />
                                                <span>Pending Reset</span>
                                              </span>
                                            ) : (
                                              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center w-max space-x-1">
                                                <ShieldCheck className="w-3 h-3" />
                                                <span>Active & Verified</span>
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-4 px-6">
                                            <span className="text-xs font-semibold text-emerald-600">Active</span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* TAB 2: DEPARTMENT & LEADERSHIP */}
                        {membersInnerTab === 'dept-leadership' && (
                          <div className="space-y-6">
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                              <div>
                                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                                  <Sliders className="w-5 h-5 text-rccg-blue" />
                                  <span>Department & Leadership Allocation</span>
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">Assign members to active parish departments and designate Head of Department (HOD) leaders.</p>
                              </div>
                            </div>

                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs text-slate-600">
                                  <thead className="bg-slate-50 text-slate-700 uppercase font-bold">
                                    <tr>
                                      <th className="py-3 px-4">Member Name</th>
                                      <th className="py-3 px-4">Whatsapp / Email</th>
                                      <th className="py-3 px-4">Current Role</th>
                                      <th className="py-3 px-4">Assigned Department</th>
                                      <th className="py-3 px-4">Leadership / HOD</th>
                                      <th className="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {members.map((m) => (
                                      <tr key={m.id} className="hover:bg-slate-50">
                                        <td className="py-4 px-4 font-bold text-slate-900">
                                          <div>{m.surname}, {m.firstname}</div>
                                          <div className="text-[11px] text-slate-400 font-normal">Joined: {m.dateJoined}</div>
                                        </td>
                                        <td className="py-4 px-4 text-slate-600">
                                          <div className="font-mono font-bold text-rccg-blue">{m.whatsappNumber}</div>
                                          <div className="text-[11px] text-slate-500">{m.email}</div>
                                        </td>
                                        <td className="py-4 px-4 font-bold text-slate-800">
                                          <span className={`px-2.5 py-1 rounded-full text-[11px] ${m.role === 'Minister' ? 'bg-purple-100 text-purple-800' :
                                              m.role === 'Workforce' ? 'bg-blue-100 text-blue-800' :
                                                'bg-slate-100 text-slate-700'
                                            }`}>
                                            {m.role}
                                          </span>
                                        </td>
                                        <td className="py-4 px-4 font-bold text-slate-800">
                                          {m.assignedDepartment ? (
                                            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-lg">
                                              {m.assignedDepartment}
                                            </span>
                                          ) : (
                                            <span className="text-slate-400 italic">Unassigned</span>
                                          )}
                                        </td>
                                        <td className="py-4 px-4">
                                          {m.isHod ? (
                                            <span className="bg-amber-100 text-amber-900 border border-amber-300 font-bold px-2.5 py-1 rounded-full flex items-center w-max gap-1">
                                              <span>👑 HOD</span>
                                            </span>
                                          ) : (
                                            <span className="text-slate-400 text-xs">—</span>
                                          )}
                                        </td>
                                        <td className="py-4 px-4 text-right">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDeptAssignModalMember(m);
                                              setSelectedDept(m.assignedDepartment || 'Ushering & Protocol');
                                              setIsHodToggle(!!m.isHod);
                                            }}
                                            className="px-4 py-2 rounded-xl bg-rccg-blue text-white text-xs font-bold shadow hover:bg-rccg-navy transition cursor-pointer"
                                          >
                                            Assign
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* SUB-PANEL 4: USER & ACCESS GOVERNANCE (ROLE ASSIGNMENT & PERMISSION MATRIX) */}
                {userSubTab === 'role-assignment' && (
                  <UserAccessGovernance currentUser={currentUser} />
                )}

                {/* SUB-PANEL 2: MINISTERS DIRECTORY */}
                {userSubTab === 'ministers' && (
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">Parish Ministers & Leadership Directory ({ministers.length})</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Ordained parish ministers, leaders, and officers assigned through role elevation.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                      {ministers.map((m) => (
                        <div key={m.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-rccg-blue text-white flex items-center justify-center font-bold text-sm shadow">
                            {m.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-900">{m.fullName}</div>
                            <div className="text-xs text-slate-500 font-mono">{m.title}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}



                {/* SUB-PANEL 4: WORKERS REGISTRATION APPLICATIONS */}
                {userSubTab === 'workers-registration' && (
                  <div className="space-y-6">
                    {/* PIPELINE STATS SUMMARY */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Workforce Submissions</div>
                        <div className="text-2xl font-black text-slate-900">{workerRegistrations.length}</div>
                        <div className="text-[11px] text-emerald-600 font-semibold">Website & Portal Forms</div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending Minister Follow-up</div>
                        <div className="text-2xl font-black text-amber-600">
                          {workerRegistrations.filter(w => !w.assignedMinisterId).length}
                        </div>
                        <div className="text-[11px] text-amber-600 font-semibold">Requires Minister Assignment</div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active In Training</div>
                        <div className="text-2xl font-black text-rccg-blue">
                          {workerRegistrations.filter(w => w.currentStage !== 'Approved Worker').length}
                        </div>
                        <div className="text-[11px] text-rccg-blue font-semibold">Baptism / Believers / WIT</div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Approved Full Workers</div>
                        <div className="text-2xl font-black text-emerald-600">
                          {workerRegistrations.filter(w => w.currentStage === 'Approved Worker').length}
                        </div>
                        <div className="text-[11px] text-emerald-600 font-semibold">Graduated & Active</div>
                      </div>
                    </div>

                    {/* WORKER APPLICATIONS LIST */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
                      <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <UserCheck className="w-5 h-5 text-rccg-blue" />
                            <span>Workforce Application Pipeline & Class Progression</span>
                          </h3>
                          <p className="text-xs text-slate-500">Track website applicants, assign follow-up ministers, and manage training progression.</p>
                        </div>
                      </div>

                      <div className="space-y-6">
                        {workerRegistrations.map((worker) => (
                          <div key={worker.id} className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition space-y-4">

                            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-200 pb-4">
                              <div>
                                <div className="flex items-center gap-3">
                                  <h4 className="text-base font-bold text-slate-900">{worker.fullName}</h4>
                                  <span className="bg-blue-100 text-rccg-blue font-bold text-[11px] px-2.5 py-0.5 rounded-full">
                                    {worker.preferredDepartment}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3 mt-1 font-medium">
                                  <span>📧 {worker.email}</span>
                                  <span>📞 {worker.phone}</span>
                                  <span>📅 Submitted: {worker.submissionDate}</span>
                                </div>
                              </div>

                              {/* ASSIGNED MINISTER BADGE & ACTION */}
                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <div className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Follow-up Minister</div>
                                  <div className={`text-xs font-bold ${worker.assignedMinisterName ? 'text-slate-800' : 'text-amber-600'}`}>
                                    {worker.assignedMinisterName || '⚠️ Unassigned'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssignModalCandidate(worker);
                                    setSelectedMinisterIdToAssign(worker.assignedMinisterId || '');
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition shadow-sm cursor-pointer"
                                >
                                  Assign Minister
                                </button>
                              </div>
                            </div>

                            {/* CLASS PROGRESSION STEPPER */}
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                              {/* 1. BAPTISMAL CLASS */}
                              <div className={`p-3 rounded-xl border text-xs space-y-1 ${worker.currentStage === 'Baptismal Class'
                                  ? 'bg-blue-50 border-rccg-blue text-slate-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-600'
                                }`}>
                                <div className="flex justify-between items-center">
                                  <span className="font-bold">1. Baptismal Class</span>
                                  {worker.currentStage === 'Baptismal Class' && <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded">Active</span>}
                                </div>
                                <p className="text-[11px] text-slate-500 font-normal">Water & Spirit Baptism foundation</p>
                              </div>

                              {/* 2. BELIEVERS CLASS */}
                              <div className={`p-3 rounded-xl border text-xs space-y-1 ${worker.currentStage === 'Believers Class'
                                  ? 'bg-blue-50 border-rccg-blue text-slate-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-600'
                                }`}>
                                <div className="flex justify-between items-center">
                                  <span className="font-bold">2. Believer's Class</span>
                                  {worker.currentStage === 'Believers Class' && <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded">Active</span>}
                                </div>
                                <p className="text-[11px] text-slate-500 font-normal">Christian doctrine & church roots</p>
                              </div>

                              {/* 3. WORKER IN TRAINING */}
                              <div className={`p-3 rounded-xl border text-xs space-y-1 ${worker.currentStage === 'Worker in Training'
                                  ? 'bg-blue-50 border-rccg-blue text-slate-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-600'
                                }`}>
                                <div className="flex justify-between items-center">
                                  <span className="font-bold">3. Worker in Training</span>
                                  {worker.currentStage === 'Worker in Training' && <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded">Active</span>}
                                </div>
                                <p className="text-[11px] text-slate-500 font-normal">Workforce ethics & service rules</p>
                              </div>

                              {/* 4. APPROVED WORKER */}
                              <div className={`p-3 rounded-xl border text-xs space-y-1 ${worker.currentStage === 'Approved Worker'
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-600'
                                }`}>
                                <div className="flex justify-between items-center">
                                  <span className="font-bold">4. Full Worker</span>
                                  {worker.currentStage === 'Approved Worker' && <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded">Graduated</span>}
                                </div>
                                <p className="text-[11px] text-slate-500 font-normal">Assigned to active department</p>
                              </div>
                            </div>

                            {/* CERTIFICATES & ADVANCE ACTION BAR */}
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-3.5 rounded-xl border border-slate-200">

                              {/* CERTIFICATE BADGES */}
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">Certificates:</span>

                                {/* BAPTISM CERT */}
                                <span className={`text-[11px] px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${worker.certificates.baptismCertName ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                                  }`}>
                                  <Paperclip className="w-3 h-3" />
                                  <span>Baptism: {worker.certificates.baptismCertName ? worker.certificates.baptismCertName : 'Not Provided'}</span>
                                </span>

                                {/* BELIEVERS CERT */}
                                <span className={`text-[11px] px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${worker.certificates.believersCertName ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                                  }`}>
                                  <Paperclip className="w-3 h-3" />
                                  <span>Believer's: {worker.certificates.believersCertName ? worker.certificates.believersCertName : 'Not Provided'}</span>
                                </span>

                                {/* WIT CERT */}
                                <span className={`text-[11px] px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${worker.certificates.witCertName ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                                  }`}>
                                  <Paperclip className="w-3 h-3" />
                                  <span>WIT: {worker.certificates.witCertName ? worker.certificates.witCertName : 'Not Provided'}</span>
                                </span>

                                <button
                                  type="button"
                                  onClick={() => setCertModalCandidate(worker)}
                                  className="text-[11px] text-rccg-blue font-bold hover:underline ml-1 cursor-pointer"
                                >
                                  Manage Certs
                                </button>
                              </div>

                              {/* ADVANCE CLASS BUTTONS */}
                              <div className="flex items-center gap-2 w-full sm:w-auto">
                                {worker.currentStage === 'Baptismal Class' && (
                                  <button
                                    type="button"
                                    onClick={() => handleAdvanceWorkerStage(worker.id, 'Believers Class', 'Enrolled')}
                                    className="px-3.5 py-1.5 rounded-xl bg-rccg-blue text-white text-xs font-bold shadow hover:bg-rccg-navy transition cursor-pointer"
                                  >
                                    Advance to Believer's Class →
                                  </button>
                                )}

                                {worker.currentStage === 'Believers Class' && (
                                  <button
                                    type="button"
                                    onClick={() => handleAdvanceWorkerStage(worker.id, 'Worker in Training', 'Enrolled')}
                                    className="px-3.5 py-1.5 rounded-xl bg-rccg-blue text-white text-xs font-bold shadow hover:bg-rccg-navy transition cursor-pointer"
                                  >
                                    Advance to Worker in Training →
                                  </button>
                                )}

                                {worker.currentStage === 'Worker in Training' && (
                                  <button
                                    type="button"
                                    onClick={() => handleAdvanceWorkerStage(worker.id, 'Approved Worker', 'Completed')}
                                    className="px-3.5 py-1.5 rounded-xl bg-rccg-green text-white text-xs font-bold shadow hover:bg-emerald-700 transition cursor-pointer"
                                  >
                                    Approve as Full Worker ✓
                                  </button>
                                )}

                                {worker.currentStage === 'Approved Worker' && (
                                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-xl">
                                    Active Full Worker
                                  </span>
                                )}
                              </div>
                            </div>

                            {worker.notes && (
                              <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200 italic">
                                <span className="font-bold not-italic text-slate-800">Applicant Notes:</span> "{worker.notes}"
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-PANEL 5: DUTY ROSTER ASSIGNMENTS */}
                {userSubTab === 'assignment' && (currentUser?.role !== 'HOD' || getHodDepartment(currentUser) !== 'Follow-up & Welfare') && (
                  <div className="space-y-6">

                    {/* SUCCESS ALERT TOAST */}
                    {rosterSuccessAlert && (
                      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 font-bold flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                          <span>{rosterSuccessAlert}</span>
                        </div>
                        <button onClick={() => setRosterSuccessAlert(null)} className="text-emerald-700 hover:text-emerald-950 font-bold text-xs cursor-pointer">Dismiss</button>
                      </div>
                    )}

                    {/* AUTOMATED BACKGROUND JOB POLICY NOTICE */}
                    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 rounded-2xl text-white shadow-md space-y-2 border border-indigo-800/40">
                      <div className="flex items-start gap-3">
                        <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <span>Monthly Duty Roster Policy & Background Scheduling</span>
                            <span className="px-2 py-0.5 text-[10px] uppercase font-mono bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-full">Automated Job Active</span>
                          </h3>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                            All Heads of Department (HODs) must prepare and submit monthly duty rosters at the end of every month for the upcoming month.
                            You can save your roster progress as a <strong>Draft</strong> anytime. If left unsubmitted, the system background job will automatically submit your saved draft <strong>5 days prior to month-end</strong> for Pastor & Service Coordinator publication.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* CONTROLS HEADER BAR */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">

                        {/* DEPARTMENT SELECTOR */}
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Target Department</label>
                          {currentUser?.role === 'HOD' ? (
                            <div className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-rccg-blue" />
                              <span>{getHodDepartment(currentUser)}</span>
                            </div>
                          ) : (
                            <select
                              value={rosterSelectedDept}
                              onChange={(e) => setRosterSelectedDept(e.target.value)}
                              className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-rccg-blue cursor-pointer"
                            >
                              <option value="Choir & Praise Team">Choir & Praise Team</option>
                              <option value="Ushering & Protocol">Ushering & Protocol</option>
                              <option value="Sanctuary Keepers">Sanctuary Keepers</option>
                              <option value="Media & IT">Media & IT</option>
                              <option value="Technical & Sound">Technical & Sound</option>
                              <option value="Children Ministry">Children Ministry</option>
                              <option value="Evangelism & Outreach">Evangelism & Outreach</option>
                              <option value="Follow-up & Welfare">Follow-up & Welfare</option>
                            </select>
                          )}
                        </div>

                        {/* MONTH SELECTOR */}
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Target Month</label>
                          <select
                            value={rosterSelectedMonth}
                            onChange={(e) => setRosterSelectedMonth(e.target.value)}
                            className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-rccg-blue cursor-pointer"
                          >
                            <option value="2026-10">October 2026 (Next Month)</option>
                            <option value="2026-11">November 2026</option>
                            <option value="2026-12">December 2026</option>
                            <option value="2026-09">September 2026 (Current)</option>
                          </select>
                        </div>

                        {/* CURRENT ROSTER STATUS BADGE */}
                        {(() => {
                          const activeDept = currentUser?.role === 'HOD' ? getHodDepartment(currentUser) : rosterSelectedDept;
                          const activeRoster = rosters.find(r => r.departmentName === activeDept && r.monthYear === rosterSelectedMonth);
                          const currentStatus = activeRoster?.status || 'Draft';

                          return (
                            <div className="self-end pb-0.5">
                              <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${currentStatus === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : currentStatus === 'SubmittedForApproval'
                                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                                    : 'bg-amber-100 text-amber-800 border-amber-300'
                                }`}>
                                <span className="w-2 h-2 rounded-full bg-current"></span>
                                <span>Status: {currentStatus === 'Approved' ? 'Approved & Published' : currentStatus === 'SubmittedForApproval' ? 'Submitted (Pending Review)' : 'Draft'}</span>
                              </span>
                            </div>
                          );
                        })()}
                      </div>

                      {/* ACTION BUTTONS */}
                      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">

                        {/* ADD SPECIAL EVENT / NIGHT VIGIL */}
                        <button
                          type="button"
                          onClick={() => setShowAddNightVigilModal(true)}
                          className="px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4 text-purple-600" />
                          <span>+ Add Night Vigil / Event</span>
                        </button>

                        {/* SAVE DRAFT */}
                        <button
                          type="button"
                          onClick={() => {
                            const activeDept = currentUser?.role === 'HOD' ? getHodDepartment(currentUser) : rosterSelectedDept;
                            setRosterSuccessAlert(`Draft roster saved successfully for ${activeDept} (${rosterSelectedMonth}).`);
                            setTimeout(() => setRosterSuccessAlert(null), 5000);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-sm"
                        >
                          <FileText className="w-4 h-4 text-slate-500" />
                          <span>Save Draft</span>
                        </button>

                        {/* SUBMIT FOR APPROVAL (HOD) */}
                        <button
                          type="button"
                          onClick={() => {
                            const activeDept = currentUser?.role === 'HOD' ? getHodDepartment(currentUser) : rosterSelectedDept;
                            setRosters(prev => prev.map(r => r.departmentName === activeDept && r.monthYear === rosterSelectedMonth ? { ...r, status: 'SubmittedForApproval', submittedAt: new Date().toISOString() } : r));
                            setRosterSuccessAlert(`Roster submitted to Service Coordinator & Pastor for review! Notifications scheduled.`);
                            setTimeout(() => setRosterSuccessAlert(null), 6000);
                          }}
                          className="px-4 py-2 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold shadow transition flex items-center space-x-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit for Approval</span>
                        </button>

                        {/* APPROVE & PUBLISH (PASTOR / ADMIN) */}
                        {(currentUser?.role === 'SuperAdmin' || currentUser?.role === 'Pastor' || currentUser?.role === 'ServiceCoordinator') && (
                          <button
                            type="button"
                            onClick={() => {
                              setRosters(prev => prev.map(r => r.departmentName === rosterSelectedDept && r.monthYear === rosterSelectedMonth ? { ...r, status: 'Approved', approvedAt: new Date().toISOString(), approvedBy: currentUser.fullName } : r));
                              setRosterSuccessAlert(`Roster APPROVED & PUBLISHED! Simulated email notifications dispatched to all assigned duty workers.`);
                              setTimeout(() => setRosterSuccessAlert(null), 7000);
                            }}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition flex items-center space-x-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Approve & Publish (Mails Sent)</span>
                          </button>
                        )}

                        {/* DOWNLOAD / WHATSAPP SHARE */}
                        <button
                          type="button"
                          onClick={() => setShowRosterExportModal(true)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Download / Share (WhatsApp)</span>
                        </button>

                        {/* PRINT PDF OFFICIAL SCHEDULE (MATCHING MASTER SCHEDULE IMAGE 1) */}
                        <button
                          type="button"
                          onClick={() => setShowPrintPdfModal(true)}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow border border-slate-700"
                        >
                          <Printer className="w-3.5 h-3.5 text-amber-400" />
                          <span>Print PDF Official Schedule</span>
                        </button>
                      </div>
                    </div>

                    {/* DUTY ROSTER ASSIGNMENT SERVICES GRID */}
                    {(() => {
                      const targetDept = currentUser?.role === 'HOD' ? getHodDepartment(currentUser) : rosterSelectedDept;
                      const activeRoster = rosters.find(r => r.departmentName === targetDept && r.monthYear === rosterSelectedMonth);

                      // Filter members strictly for target department
                      const deptWorkers = members.filter(m => m.assignedDepartment === targetDept);

                      // Default list of recurring services for October 2026 if empty
                      const defaultServiceList = [
                        { id: 'srv1', serviceDate: '2026-10-04', serviceTypeName: 'Sunday 1st Service (08:00 AM)', dayName: 'Sunday' },
                        { id: 'srv2', serviceDate: '2026-10-04', serviceTypeName: 'Sunday 2nd Service (10:00 AM)', dayName: 'Sunday' },
                        { id: 'srv3', serviceDate: '2026-10-06', serviceTypeName: 'Tuesday Digging Deep (06:00 PM)', dayName: 'Tuesday' },
                        { id: 'srv4', serviceDate: '2026-10-08', serviceTypeName: 'Thursday Faith Clinic (06:00 PM)', dayName: 'Thursday' },
                        { id: 'srv5', serviceDate: '2026-10-11', serviceTypeName: 'Sunday 1st Service (08:00 AM)', dayName: 'Sunday' },
                        { id: 'srv6', serviceDate: '2026-10-11', serviceTypeName: 'Sunday 2nd Service (10:00 AM)', dayName: 'Sunday' },
                        { id: 'srv7', serviceDate: '2026-10-13', serviceTypeName: 'Tuesday Digging Deep (06:00 PM)', dayName: 'Tuesday' },
                        { id: 'srv8', serviceDate: '2026-10-15', serviceTypeName: 'Thursday Faith Clinic (06:00 PM)', dayName: 'Thursday' },
                        { id: 'srv9', serviceDate: '2026-10-16', serviceTypeName: 'Monthly Night Vigil (10:00 PM) - Special Event', dayName: 'Friday' },
                        { id: 'srv10', serviceDate: '2026-10-18', serviceTypeName: 'Sunday 1st Service (08:00 AM)', dayName: 'Sunday' },
                        { id: 'srv11', serviceDate: '2026-10-18', serviceTypeName: 'Sunday 2nd Service (10:00 AM)', dayName: 'Sunday' },
                        { id: 'srv12', serviceDate: '2026-10-25', serviceTypeName: 'Sunday 1st Service (08:00 AM)', dayName: 'Sunday' },
                      ];

                      return (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                              <Calendar className="w-5 h-5 text-rccg-blue" />
                              <span>Monthly Duty Roster ({targetDept} - {rosterSelectedMonth})</span>
                            </h3>
                            <span className="text-xs text-slate-500 font-medium">Click workers to toggle duty assignments (Multiple workers per service allowed)</span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {defaultServiceList
                              .filter(srv => !deletedServices.includes(srv.id))
                              .map(srv => ({
                                ...srv,
                                serviceTypeName: renamedServices[srv.id] || srv.serviceTypeName
                              }))
                              .map((srv) => {
                                // Find existing assignment if present
                                const assignment = activeRoster?.assignments?.find((a: any) => a.serviceDate === srv.serviceDate && (a.serviceTypeName === srv.serviceTypeName || srv.serviceTypeName.startsWith(a.serviceTypeName)));
                                const assignedNames: string[] = assignment?.assignedPersonNames || [];

                                const isChoir = targetDept === 'Choir & Praise Team';
                                const defaultChoirRoles = [
                                  { key: 'workersPraise', label: "Praise & Worship (Worker's Meeting)", icon: '🌅', color: 'border-amber-200 bg-amber-50/60 text-amber-950' },
                                  { key: 'mainPraise', label: "Praise & Worship (Main Service)", icon: '🔥', color: 'border-purple-200 bg-purple-50/60 text-purple-950' },
                                  { key: 'offering', label: "Offering Ministration (Main Service)", icon: '💸', color: 'border-emerald-200 bg-emerald-50/60 text-emerald-950' },
                                  { key: 'thanksgiving', label: "Thanksgiving Ministration (Main Service)", icon: '🙌', color: 'border-blue-200 bg-blue-50/60 text-blue-950' },
                                ];

                                const serviceDeletedRoles = deletedRolesPerService[srv.id] || [];
                                const serviceCustomRoles = customRolesPerService[srv.id] || [];
                                const serviceRenames = renamedRolesPerService[srv.id] || {};

                                const choirMinistrationRoles = [
                                  ...defaultChoirRoles.filter(r => !serviceDeletedRoles.includes(r.key)),
                                  ...serviceCustomRoles.filter(r => !serviceDeletedRoles.includes(r.key))
                                ].map(r => ({
                                  ...r,
                                  label: serviceRenames[r.key] || r.label
                                }));

                                const handleToggleChoirMinistration = (roleKey: string, memberName: string) => {
                                  setRosters(prev => {
                                    const targetRoster = prev.find(r => r.departmentName === targetDept && r.monthYear === rosterSelectedMonth);
                                    const existingAssignments = [...(targetRoster?.assignments || [])];
                                    const aIdx = existingAssignments.findIndex((a: any) => a.serviceDate === srv.serviceDate && (a.serviceTypeName === srv.serviceTypeName || srv.serviceTypeName.startsWith(a.serviceTypeName)));

                                    let updatedAssign: any;
                                    if (aIdx >= 0) {
                                      const currentAssign = existingAssignments[aIdx];
                                      const currentBreakdown = currentAssign.ministrationBreakdown || {};

                                      let nextBreakdown = { ...currentBreakdown };
                                      if (memberName === 'CLEAR_ROLE_ALL') {
                                        delete nextBreakdown[roleKey];
                                      } else {
                                        const currentRoleList: string[] = currentBreakdown[roleKey] || [];
                                        const nextRoleList = currentRoleList.includes(memberName)
                                          ? currentRoleList.filter(n => n !== memberName)
                                          : [...currentRoleList, memberName];
                                        nextBreakdown[roleKey] = nextRoleList;
                                      }

                                      const allAssigned = Array.from(new Set(Object.values(nextBreakdown).flat())) as string[];

                                      updatedAssign = {
                                        ...currentAssign,
                                        ministrationBreakdown: nextBreakdown,
                                        assignedPersonNames: allAssigned
                                      };
                                      existingAssignments[aIdx] = updatedAssign;
                                    } else if (memberName !== 'CLEAR_ROLE_ALL') {
                                      const nextBreakdown = { [roleKey]: [memberName] };
                                      updatedAssign = {
                                        id: `d_${Date.now()}`,
                                        serviceDate: srv.serviceDate,
                                        serviceTypeName: srv.serviceTypeName,
                                        departmentName: targetDept,
                                        dutyRole: 'Choir Ministration Breakdown',
                                        assignedPersonNames: [memberName],
                                        ministrationBreakdown: nextBreakdown,
                                        status: 'Draft'
                                      };
                                      existingAssignments.push(updatedAssign);
                                    }

                                    if (!targetRoster) {
                                      return [...prev, {
                                        id: `ros_${Date.now()}`,
                                        monthYear: rosterSelectedMonth,
                                        departmentName: targetDept,
                                        hodName: currentUser?.fullName || 'HOD Choir',
                                        status: 'Draft',
                                        assignments: existingAssignments
                                      }];
                                    } else {
                                      return prev.map(r => r.departmentName === targetDept && r.monthYear === rosterSelectedMonth ? { ...r, assignments: existingAssignments } : r);
                                    }
                                  });
                                };

                                return (
                                  <div key={srv.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5 hover:border-slate-300 transition">

                                    {/* SERVICE HEADER */}
                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2.5">
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase ${srv.dayName === 'Sunday' ? 'bg-amber-100 text-amber-800' :
                                              srv.dayName === 'Tuesday' ? 'bg-blue-100 text-blue-800' :
                                                srv.dayName === 'Thursday' ? 'bg-teal-100 text-teal-800' : 'bg-purple-100 text-purple-800'
                                            }`}>
                                            {srv.dayName}
                                          </span>
                                          <span className="text-xs font-bold text-slate-500 font-mono">{srv.serviceDate}</span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-1">
                                          <h4 className="text-sm font-bold text-slate-900">{srv.serviceTypeName}</h4>
                                          {/* EDIT SERVICE BUTTON */}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingServiceId(srv.id);
                                              setNewServiceTitleInput(srv.serviceTypeName);
                                            }}
                                            className="p-1 rounded-md text-slate-400 hover:text-rccg-blue hover:bg-slate-100 transition cursor-pointer"
                                            title="Edit Service Title"
                                          >
                                            <Pencil className="w-3.5 h-3.5" />
                                          </button>
                                          {/* DELETE SERVICE BUTTON */}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDeletedServices(prev => [...prev, srv.id]);
                                              setRosterSuccessAlert(`Deleted "${srv.serviceTypeName}" service slot from duty roster.`);
                                              setTimeout(() => setRosterSuccessAlert(null), 4000);
                                            }}
                                            className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                                            title="Delete Service Slot"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                      <span className="text-xs font-extrabold text-rccg-blue bg-blue-50 px-2.5 py-1 rounded-xl">
                                        {assignedNames.length} Assigned
                                      </span>
                                    </div>

                                    {/* SECTION 1: CHOIR & PRAISE TEAM EMBEDDED BREAKDOWN SUB-BOX (MATCHING NOTES COUNT BREAKDOWN PATTERN) */}
                                    {(currentUser?.role !== 'HOD' || targetDept === 'Choir & Praise Team') && (
                                      <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3">
                                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                                            <span className="text-rccg-blue">🎼</span> Choir Ministration Roles
                                          </span>
                                          <span className="text-[10px] text-slate-400 font-medium">Multiple members per ministration allowed</span>
                                        </div>

                                        <div className="space-y-2.5">
                                          {choirMinistrationRoles.map(mRole => {
                                            const minBreakdown = assignment?.ministrationBreakdown || {};
                                            const slotAssigned: string[] = minBreakdown[mRole.key] || [];

                                            return (
                                              <div key={mRole.key} className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-2 transition hover:border-slate-300">
                                                <div className="flex items-center justify-between">
                                                  <div className="flex items-center gap-2">
                                                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                                      <span>{mRole.icon}</span>
                                                      <span>{mRole.label}</span>
                                                    </span>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setEditingRoleState({ serviceId: srv.id, roleKey: mRole.key, currentLabel: mRole.label });
                                                        setNewRoleLabelInput(mRole.label);
                                                      }}
                                                      className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                                                      title="Edit Ministration Role Title"
                                                    >
                                                      <Pencil className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setDeletedRolesPerService(prev => ({
                                                          ...prev,
                                                          [srv.id]: [...(prev[srv.id] || []), mRole.key]
                                                        }));
                                                        handleToggleChoirMinistration(mRole.key, 'CLEAR_ROLE_ALL');
                                                        setRosterSuccessAlert(`Deleted "${mRole.label}" ministration role.`);
                                                        setTimeout(() => setRosterSuccessAlert(null), 3500);
                                                      }}
                                                      className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                                                      title="Delete Ministration Role"
                                                    >
                                                      <Trash2 className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                                    {slotAssigned.length} Assigned
                                                  </span>
                                                </div>

                                                <div className="flex flex-wrap gap-1.5">
                                                  {slotAssigned.length === 0 ? (
                                                    <span className="text-[11px] text-slate-400 italic">No choir member assigned yet</span>
                                                  ) : (
                                                    slotAssigned.map((name, idx) => (
                                                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                                        <span>👤 {name}</span>
                                                        <button
                                                          type="button"
                                                          onClick={() => handleToggleChoirMinistration(mRole.key, name)}
                                                          className="text-slate-400 hover:text-red-600 font-bold ml-0.5 cursor-pointer"
                                                          title="Remove from this ministration"
                                                        >
                                                          ×
                                                        </button>
                                                      </span>
                                                    ))
                                                  )}
                                                </div>

                                                {targetDept === 'Choir & Praise Team' && (
                                                  <div className="pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-1">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">ASSIGN:</span>
                                                    {deptWorkers.map((mem) => {
                                                      const isSlotAssigned = slotAssigned.includes(mem.fullName);
                                                      return (
                                                        <button
                                                          key={mem.id}
                                                          type="button"
                                                          onClick={() => handleToggleChoirMinistration(mRole.key, mem.fullName)}
                                                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${isSlotAssigned
                                                              ? 'bg-slate-900 text-white shadow-xs'
                                                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                                                            }`}
                                                        >
                                                          {isSlotAssigned ? `✓ ${mem.fullName}` : `+ ${mem.fullName}`}
                                                        </button>
                                                      );
                                                    })}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>

                                        {targetDept === 'Choir & Praise Team' && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setAddingRoleServiceId(srv.id);
                                              setNewRoleTitleInput('');
                                            }}
                                            className="w-full py-2 border border-dashed border-slate-300 hover:border-rccg-blue rounded-xl text-xs font-bold text-rccg-blue bg-white hover:bg-blue-50/50 transition flex items-center justify-center space-x-1.5 cursor-pointer mt-2 shadow-2xs"
                                          >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>+ Add Custom Ministration Role</span>
                                          </button>
                                        )}
                                      </div>
                                    )}

                                    {/* SECTION 2: USHERING & PROTOCOL SUB-CARD */}
                                    {(currentUser?.role !== 'HOD' || targetDept === 'Ushering & Protocol') && (
                                      <div className="bg-blue-50/40 p-4 rounded-2xl border border-blue-100 space-y-3">
                                        <div className="flex items-center justify-between border-b border-blue-100 pb-1.5">
                                          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                                            <span>🛡️</span> Ushering & Protocol (Ushers In-Charge)
                                          </span>
                                          <span className="text-[10px] text-slate-500 font-bold bg-white px-2 py-0.5 rounded-md border border-slate-200">
                                            Setup by HOD Ushering
                                          </span>
                                        </div>

                                        <div className="space-y-1.5">
                                          <label className="block text-[11px] font-bold text-slate-600">Assigned Department Personnel:</label>
                                          {assignedNames.length === 0 ? (
                                            <div className="text-xs text-slate-400 italic bg-white p-2.5 rounded-xl border border-dashed border-slate-200">
                                              No personnel assigned yet for this service slot.
                                            </div>
                                          ) : (
                                            <div className="flex flex-wrap gap-1.5">
                                              {assignedNames.map((name, nIdx) => (
                                                <span key={nIdx} className="px-2.5 py-1 rounded-xl bg-rccg-blue/10 border border-rccg-blue/30 text-rccg-blue text-xs font-bold flex items-center gap-1.5">
                                                  <span>👤 {name}</span>
                                                  {targetDept === 'Ushering & Protocol' && (
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        const updatedNames = assignedNames.filter(n => n !== name);
                                                        setRosters(prev => prev.map(r => {
                                                          if (r.departmentName === targetDept && r.monthYear === rosterSelectedMonth) {
                                                            const existingAssignments = r.assignments || [];
                                                            const assignIdx = existingAssignments.findIndex((a: any) => a.serviceDate === srv.serviceDate);
                                                            if (assignIdx >= 0) {
                                                              existingAssignments[assignIdx] = { ...existingAssignments[assignIdx], assignedPersonNames: updatedNames };
                                                            }
                                                            return { ...r, assignments: [...existingAssignments] };
                                                          }
                                                          return r;
                                                        }));
                                                      }}
                                                      className="text-slate-400 hover:text-red-600 font-bold cursor-pointer"
                                                      title="Remove from service"
                                                    >
                                                      ×
                                                    </button>
                                                  )}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                        </div>

                                        {targetDept === 'Ushering & Protocol' && (
                                          <div className="pt-2 border-t border-slate-200/50">
                                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Assign / Toggle Members:</label>
                                            <div className="flex flex-wrap gap-1.5">
                                              {deptWorkers.map((mem) => {
                                                const isAssigned = assignedNames.includes(mem.fullName);
                                                return (
                                                  <button
                                                    key={mem.id}
                                                    type="button"
                                                    onClick={() => {
                                                      const nextNames = isAssigned
                                                        ? assignedNames.filter(n => n !== mem.fullName)
                                                        : [...assignedNames, mem.fullName];

                                                      setRosters(prev => {
                                                        const targetRoster = prev.find(r => r.departmentName === targetDept && r.monthYear === rosterSelectedMonth);
                                                        if (!targetRoster) {
                                                          const newRoster = {
                                                            id: `ros_${Date.now()}`,
                                                            monthYear: rosterSelectedMonth,
                                                            departmentName: targetDept,
                                                            hodName: currentUser?.fullName || 'Department HOD',
                                                            status: 'Draft',
                                                            assignments: [
                                                              {
                                                                id: `d_${Date.now()}`,
                                                                serviceDate: srv.serviceDate,
                                                                serviceTypeName: srv.serviceTypeName,
                                                                departmentName: targetDept,
                                                                dutyRole: 'Service Ministration',
                                                                assignedPersonNames: nextNames,
                                                                status: 'Draft'
                                                              }
                                                            ]
                                                          };
                                                          return [...prev, newRoster];
                                                        } else {
                                                          return prev.map(r => {
                                                            if (r.departmentName === targetDept && r.monthYear === rosterSelectedMonth) {
                                                              const existingList = [...(r.assignments || [])];
                                                              const aIdx = existingList.findIndex(a => a.serviceDate === srv.serviceDate && a.serviceTypeName === srv.serviceTypeName);
                                                              if (aIdx >= 0) {
                                                                existingList[aIdx] = { ...existingList[aIdx], assignedPersonNames: nextNames };
                                                              } else {
                                                                existingList.push({
                                                                  id: `d_${Date.now()}`,
                                                                  serviceDate: srv.serviceDate,
                                                                  serviceTypeName: srv.serviceTypeName,
                                                                  departmentName: targetDept,
                                                                  dutyRole: 'Service Ministration',
                                                                  assignedPersonNames: nextNames,
                                                                  status: 'Draft'
                                                                });
                                                              }
                                                              return { ...r, assignments: existingList };
                                                            }
                                                            return r;
                                                          });
                                                        }
                                                      });
                                                    }}
                                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition flex items-center space-x-1 cursor-pointer ${isAssigned
                                                        ? 'bg-rccg-blue text-white border-rccg-blue shadow-sm'
                                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                                      }`}
                                                  >
                                                    <span>{isAssigned ? '✓' : '+'}</span>
                                                    <span>{mem.fullName}</span>
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* SECTION 3: SERVICE LEADERSHIP (COORDINATOR, MINISTER, OPEN HEAVENS LEADER) */}
                                    <div className="bg-gradient-to-br from-amber-50/60 via-purple-50/40 to-indigo-50/50 p-4 rounded-2xl border border-amber-200/80 space-y-3">
                                      <div className="flex items-center justify-between border-b border-amber-200/60 pb-1.5">
                                        <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                                          <span>👑</span> Service Leadership (Coordinator, Minister & Open Heavens Leader)
                                        </span>
                                        <span className="text-[10px] font-extrabold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                                          Interactive Pickers
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                                        {/* COORDINATOR WITH MULTI-PICK DROPDOWN */}
                                        <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2 shadow-2xs">
                                          <div className="flex items-center justify-between">
                                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Coordinator *</label>
                                            <span className="text-[10px] text-slate-400 font-bold">Pick to add</span>
                                          </div>

                                          {/* Current Badges */}
                                          <div className="flex flex-wrap gap-1">
                                            {(() => {
                                              const raw = adminRosterScheduleData[srv.id]?.coordinator || '';
                                              const list = raw ? raw.split(',').map(s => s.trim()).filter(Boolean) : [];
                                              if (list.length === 0) {
                                                return <span className="text-[11px] text-slate-400 italic">No coordinator assigned</span>;
                                              }
                                              return list.map((name, idx) => (
                                                <span key={idx} className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-bold flex items-center gap-1">
                                                  <span>👤 {name}</span>
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const newList = list.filter(n => n !== name);
                                                      setAdminRosterScheduleData(prev => ({
                                                        ...prev,
                                                        [srv.id]: {
                                                          ...(prev[srv.id] || { coordinator: '', usherInCharge: '', praiseLeader: '', officiatingMinister: '', openHeavensLeader: '' }),
                                                          coordinator: newList.join(', ')
                                                        }
                                                      }));
                                                    }}
                                                    className="text-amber-700 hover:text-red-600 font-bold ml-0.5 cursor-pointer"
                                                  >
                                                    ×
                                                  </button>
                                                </span>
                                              ));
                                            })()}
                                          </div>

                                          {/* Add Dropdown */}
                                          <select
                                            value=""
                                            onChange={(e) => {
                                              const newName = e.target.value;
                                              if (!newName) return;
                                              setAdminRosterScheduleData(prev => {
                                                const current = prev[srv.id]?.coordinator || '';
                                                const list = current ? current.split(',').map(s => s.trim()).filter(Boolean) : [];
                                                if (list.includes(newName)) return prev;
                                                return {
                                                  ...prev,
                                                  [srv.id]: {
                                                    ...(prev[srv.id] || { coordinator: '', usherInCharge: '', praiseLeader: '', officiatingMinister: '', openHeavensLeader: '' }),
                                                    coordinator: [...list, newName].join(', ')
                                                  }
                                                };
                                              });
                                            }}
                                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-rccg-blue cursor-pointer"
                                          >
                                            <option value="">+ Click to add Coordinator...</option>
                                            <optgroup label="Ordained Ministers / Pastors">
                                              {ministers.map((m) => (
                                                <option key={m.id} value={m.fullName}>{m.fullName}</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="All Parish Members (Ushering, Choir, etc.)">
                                              {members.map((mem) => (
                                                <option key={mem.id} value={mem.fullName}>{mem.fullName} ({mem.assignedDepartment || 'Member'})</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="Common Coordinators">
                                              <option value="BRO. PHILLIP">BRO. PHILLIP</option>
                                              <option value="BRO. DANIEL">BRO. DANIEL</option>
                                              <option value="VIGIL">VIGIL</option>
                                            </optgroup>
                                          </select>
                                        </div>

                                        {/* MINISTER DROPDOWN */}
                                        <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2 shadow-2xs">
                                          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Minister *</label>
                                          <select
                                            value={adminRosterScheduleData[srv.id]?.officiatingMinister || ''}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setAdminRosterScheduleData(prev => ({
                                                ...prev,
                                                [srv.id]: {
                                                  ...(prev[srv.id] || { coordinator: '', usherInCharge: '', praiseLeader: '', officiatingMinister: '', openHeavensLeader: '' }),
                                                  officiatingMinister: val
                                                }
                                              }));
                                            }}
                                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-rccg-blue cursor-pointer"
                                          >
                                            <option value="">-- Select Minister / Preacher --</option>
                                            <optgroup label="Ordained Ministers / Pastors">
                                              {ministers.map((m) => (
                                                <option key={m.id} value={m.fullName}>{m.fullName}</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="Ushering Department">
                                              {members.filter(m => m.assignedDepartment === 'Ushering & Protocol').map((mem) => (
                                                <option key={mem.id} value={mem.fullName}>{mem.fullName} (Ushering)</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="Choir & Music Ministry">
                                              {members.filter(m => m.assignedDepartment === 'Choir & Praise Team').map((mem) => (
                                                <option key={mem.id} value={mem.fullName}>{mem.fullName} (Choir)</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="All Parish Members (Any Department)">
                                              {members.map((mem) => (
                                                <option key={mem.id} value={mem.fullName}>{mem.fullName} ({mem.assignedDepartment || 'Member'})</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="Visiting / General Overseer">
                                              <option value="DADDY G.O.">DADDY G.O.</option>
                                              <option value="MUMMY G.O.">MUMMY G.O.</option>
                                              <option value="PST. ADETUNJI">PST. ADETUNJI</option>
                                              <option value="DEACON IDOWU">DEACON IDOWU</option>
                                              <option value="BRO. SAMUEL EGBA">BRO. SAMUEL EGBA</option>
                                              <option value="BRO. MICHAEL SHONIBARE">BRO. MICHAEL SHONIBARE</option>
                                              <option value="MUMMY CHUKWUMA">MUMMY CHUKWUMA</option>
                                              <option value="BRO. RAPHAEL">BRO. RAPHAEL</option>
                                              <option value="SIS. MERCY ZAINAB">SIS. MERCY ZAINAB</option>
                                              <option value="GUEST MINISTER">GUEST MINISTER</option>
                                            </optgroup>
                                          </select>
                                        </div>

                                        {/* OPEN HEAVENS LEADER WITH MULTI-PICK DROPDOWN */}
                                        <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2 shadow-2xs">
                                          <div className="flex items-center justify-between">
                                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Open Heavens Leader</label>
                                            <span className="text-[10px] text-slate-400 font-bold">Pick to add</span>
                                          </div>

                                          {/* Current Badges */}
                                          <div className="flex flex-wrap gap-1">
                                            {(() => {
                                              const raw = adminRosterScheduleData[srv.id]?.openHeavensLeader || '';
                                              const list = raw ? raw.split(',').map(s => s.trim()).filter(Boolean) : [];
                                              if (list.length === 0) {
                                                return <span className="text-[11px] text-slate-400 italic">No leader assigned</span>;
                                              }
                                              return list.map((name, idx) => (
                                                <span key={idx} className="px-2 py-0.5 rounded-md bg-purple-100 border border-purple-200 text-purple-900 text-[11px] font-bold flex items-center gap-1">
                                                  <span>📖 {name}</span>
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const newList = list.filter(n => n !== name);
                                                      setAdminRosterScheduleData(prev => ({
                                                        ...prev,
                                                        [srv.id]: {
                                                          ...(prev[srv.id] || { coordinator: '', usherInCharge: '', praiseLeader: '', officiatingMinister: '', openHeavensLeader: '' }),
                                                          openHeavensLeader: newList.join(', ')
                                                        }
                                                      }));
                                                    }}
                                                    className="text-purple-700 hover:text-red-600 font-bold ml-0.5 cursor-pointer"
                                                  >
                                                    ×
                                                  </button>
                                                </span>
                                              ));
                                            })()}
                                          </div>

                                          {/* Add Dropdown */}
                                          <select
                                            value=""
                                            onChange={(e) => {
                                              const newName = e.target.value;
                                              if (!newName) return;
                                              setAdminRosterScheduleData(prev => {
                                                const current = prev[srv.id]?.openHeavensLeader || '';
                                                const list = current ? current.split(',').map(s => s.trim()).filter(Boolean) : [];
                                                if (list.includes(newName)) return prev;
                                                return {
                                                  ...prev,
                                                  [srv.id]: {
                                                    ...(prev[srv.id] || { coordinator: '', usherInCharge: '', praiseLeader: '', officiatingMinister: '', openHeavensLeader: '' }),
                                                    openHeavensLeader: [...list, newName].join(', ')
                                                  }
                                                };
                                              });
                                            }}
                                            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-rccg-blue cursor-pointer"
                                          >
                                            <option value="">+ Click to add Open Heavens Leader...</option>
                                            <optgroup label="Ordained Ministers / Pastors">
                                              {ministers.map((m) => (
                                                <option key={m.id} value={m.fullName}>{m.fullName}</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="All Parish Members (Ushering, Choir, etc.)">
                                              {members.map((mem) => (
                                                <option key={mem.id} value={mem.fullName}>{mem.fullName} ({mem.assignedDepartment || 'Member'})</option>
                                              ))}
                                            </optgroup>
                                            <optgroup label="Common Leaders">
                                              <option value="SIS. PRAISE">SIS. PRAISE</option>
                                              <option value="BRO. JOHNSON (GANGAN)">BRO. JOHNSON (GANGAN)</option>
                                              <option value="SIS. BLESSING">SIS. BLESSING</option>
                                              <option value="VIGIL">VIGIL</option>
                                            </optgroup>
                                          </select>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      );
                    })()}

                  </div>
                )}
              </div>
            )}

            {/* HOUSE FELLOWSHIP & OUTREACH TAB */}
            {activeTab === 'fellowship' && (
              <div className="space-y-6">

                {/* SUB-TABS NAVIGATION HEADER */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-6 h-6 text-rccg-blue" />
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">Parish Fellowship & Outreach Reports</h2>
                      <p className="text-xs text-slate-500">Record weekly house fellowship attendance & street evangelism souls won.</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                    <button
                      onClick={() => setFellowshipSubTab('house-fellowship')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${fellowshipSubTab === 'house-fellowship'
                          ? 'bg-rccg-blue text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                        }`}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>House Fellowship ({houseFellowshipReports.length})</span>
                    </button>

                    <button
                      onClick={() => setFellowshipSubTab('outreach')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${fellowshipSubTab === 'outreach'
                          ? 'bg-rccg-red text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                        }`}
                    >
                      <MapPin className="w-4 h-4" />
                      <span>Church on the Street Outreach ({outreachReports.length})</span>
                    </button>
                  </div>
                </div>

                {/* SUB-TAB 1: HOUSE FELLOWSHIP REPORTS */}
                {fellowshipSubTab === 'house-fellowship' && (
                  <div className="space-y-6">
                    {/* SHAREABLE HOUSE FELLOWSHIP REPORT LINK BANNER */}
                    <div className="bg-gradient-to-r from-rccg-blue via-rccg-navy to-purple-950 p-5 rounded-2xl text-white shadow-md space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                          <h3 className="text-sm font-bold flex items-center gap-2">
                            <Share2 className="w-4 h-4 text-emerald-300" />
                            <span>Shareable House Fellowship Report Link</span>
                          </h3>
                          <p className="text-xs text-blue-100 mt-0.5">Share this link on WhatsApp groups for House Fellowship Center Leaders to log weekly reports directly.</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              const shareableUrl = `${window.location.origin}${window.location.pathname}?report=fellowship`;
                              navigator.clipboard.writeText(shareableUrl);
                              showNotification("House Fellowship report link copied to clipboard! Share on WhatsApp.");
                            }}
                            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy WhatsApp Link</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowPublicFellowshipForm(true)}
                            className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Preview Form</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 1. TOP FORM */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                      <div className="flex items-center justify-between border-b pb-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2.5 bg-rccg-blue/10 rounded-xl text-rccg-blue">
                            <Building2 className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-slate-900">Submit House Fellowship Weekly Report</h3>
                            <p className="text-xs text-slate-500">For Center Leaders and Ushering Admin oversight.</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-blue-50 text-rccg-blue rounded-full text-xs font-bold font-mono border border-blue-200">
                          Weekly Entry
                        </span>
                      </div>

                      <form onSubmit={handleHouseFellowshipSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Center / Location Name *</label>
                            <input
                              type="text"
                              required
                              value={fellowshipCenter}
                              onChange={(e) => setFellowshipCenter(e.target.value)}
                              placeholder="e.g. Grace Center - Victoria Island"
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Study Topic / Manual Title</label>
                            <input
                              type="text"
                              value={fellowshipTopic}
                              onChange={(e) => setFellowshipTopic(e.target.value)}
                              placeholder="e.g. Living a Life of Holiness"
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Men Count</label>
                            <input
                              type="number"
                              value={fellowshipMen}
                              onChange={(e) => setFellowshipMen(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Women Count</label>
                            <input
                              type="number"
                              value={fellowshipWomen}
                              onChange={(e) => setFellowshipWomen(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Children Count</label>
                            <input
                              type="number"
                              value={fellowshipChildren}
                              onChange={(e) => setFellowshipChildren(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Offering Amount ({org.baseCurrency})</label>
                            <input
                              type="number"
                              value={fellowshipOffering}
                              onChange={(e) => setFellowshipOffering(parseFloat(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-bold text-emerald-700"
                            />
                          </div>
                        </div>

                        <button type="submit" className="w-full py-3 bg-rccg-blue hover:bg-blue-900 text-white font-extrabold text-sm rounded-xl shadow-md transition cursor-pointer">
                          Submit House Fellowship Report
                        </button>
                      </form>
                    </div>

                    {/* 2. GET ALL BELOW SORTED BY MOST RECENT */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden space-y-4 p-6">
                      <div className="flex justify-between items-center border-b pb-4">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                            <Clock className="w-4 h-4 text-rccg-blue" />
                            <span>Submitted House Fellowship Reports</span>
                          </h3>
                          <p className="text-xs text-slate-500">Sorted by most recent entry date.</p>
                        </div>
                        <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold font-mono">
                          {houseFellowshipReports.length} Reports Logged
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                              <th className="py-3 px-4">Date</th>
                              <th className="py-3 px-4">Center / Location</th>
                              <th className="py-3 px-4">Study Topic</th>
                              <th className="py-3 px-4 text-center">Attendance (M/W/C)</th>
                              <th className="py-3 px-4 text-center">Total Att.</th>
                              <th className="py-3 px-4 text-right">Offering ({org.baseCurrency})</th>
                              <th className="py-3 px-4">Center Leader</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs font-medium">
                            {houseFellowshipReports
                              .sort((a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime())
                              .map((rep) => (
                                <tr key={rep.id} className="hover:bg-slate-50/80 transition">
                                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{rep.reportDate}</td>
                                  <td className="py-3 px-4 font-bold text-rccg-blue">{rep.centerName}</td>
                                  <td className="py-3 px-4 text-slate-700">{rep.studyTopic}</td>
                                  <td className="py-3 px-4 text-center font-mono text-slate-600">
                                    {rep.menCount} / {rep.womenCount} / {rep.childrenCount}
                                  </td>
                                  <td className="py-3 px-4 text-center font-bold text-slate-900">
                                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-rccg-blue border border-blue-200 font-mono">
                                      {rep.totalAttendance}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-right font-bold text-emerald-700 font-mono">
                                    {rep.offeringAmount.toLocaleString()}
                                  </td>
                                  <td className="py-3 px-4 text-slate-600 font-semibold">{rep.leaderName || 'Center Leader'}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: CHURCH ON THE STREET (OUTREACH) */}
                {fellowshipSubTab === 'outreach' && (
                  <div className="space-y-6">
                    {/* SHAREABLE OUTREACH REPORT LINK BANNER */}
                    <div className="bg-gradient-to-r from-rccg-red via-red-900 to-purple-950 p-5 rounded-2xl text-white shadow-md space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                          <h3 className="text-sm font-bold flex items-center gap-2">
                            <Share2 className="w-4 h-4 text-amber-300" />
                            <span>Shareable Church on the Street Outreach Link</span>
                          </h3>
                          <p className="text-xs text-red-100 mt-0.5">Share this link on WhatsApp groups for Evangelism Street Leaders to log outreach reports & souls won directly.</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              const shareableUrl = `${window.location.origin}${window.location.pathname}?report=outreach`;
                              navigator.clipboard.writeText(shareableUrl);
                              showNotification("Outreach report link copied to clipboard! Share on WhatsApp.");
                            }}
                            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-900 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy WhatsApp Link</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowPublicOutreachForm(true)}
                            className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Preview Form</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 1. TOP FORM */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                      <div className="flex items-center justify-between border-b pb-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2.5 bg-rccg-red/10 rounded-xl text-rccg-red">
                            <MapPin className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-slate-900">Church on the Street (Outreach Report)</h3>
                            <p className="text-xs text-slate-500">Record outreach souls won & street attendance.</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-red-50 text-rccg-red rounded-full text-xs font-bold font-mono border border-red-200">
                          Evangelism Log
                        </span>
                      </div>

                      <form onSubmit={handleOutreachSubmit} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Outreach Street / Location *</label>
                          <input
                            type="text"
                            required
                            value={outreachLocation}
                            onChange={(e) => setOutreachLocation(e.target.value)}
                            placeholder="e.g. Market Square Outreach"
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-rccg-red focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Men Reached</label>
                            <input
                              type="number"
                              value={outreachMen}
                              onChange={(e) => setOutreachMen(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Women Reached</label>
                            <input
                              type="number"
                              value={outreachWomen}
                              onChange={(e) => setOutreachWomen(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Children Reached</label>
                            <input
                              type="number"
                              value={outreachChildren}
                              onChange={(e) => setOutreachChildren(parseInt(e.target.value) || 0)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-rccg-red mb-1">Souls Won (Converts)</label>
                            <input
                              type="number"
                              value={outreachSouls}
                              onChange={(e) => setOutreachSouls(parseInt(e.target.value) || 0)}
                              className="w-full bg-red-50 border border-red-300 rounded-xl px-4 py-2 text-sm font-black text-rccg-red focus:ring-2 focus:ring-red-500 focus:outline-none"
                            />
                          </div>
                        </div>

                        <button type="submit" className="w-full py-3 bg-rccg-red hover:bg-red-700 text-white font-extrabold text-sm rounded-xl shadow-md transition cursor-pointer">
                          Submit Outreach Report
                        </button>
                      </form>
                    </div>

                    {/* 2. GET ALL BELOW SORTED BY MOST RECENT */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden space-y-4 p-6">
                      <div className="flex justify-between items-center border-b pb-4">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                            <Clock className="w-4 h-4 text-rccg-red" />
                            <span>Submitted Church on the Street Outreach Logs</span>
                          </h3>
                          <p className="text-xs text-slate-500">Sorted by most recent outreach date.</p>
                        </div>
                        <span className="px-3 py-1 bg-red-50 text-rccg-red rounded-full text-xs font-bold font-mono border border-red-200">
                          {outreachReports.length} Outreaches Logged
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                              <th className="py-3 px-4">Date</th>
                              <th className="py-3 px-4">Outreach Street / Location</th>
                              <th className="py-3 px-4 text-center">People Reached (M/W/C)</th>
                              <th className="py-3 px-4 text-center">Total Reached</th>
                              <th className="py-3 px-4 text-center font-bold text-rccg-red">Souls Won (Converts)</th>
                              <th className="py-3 px-4">Evangelism Leader</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs font-medium">
                            {outreachReports
                              .sort((a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime())
                              .map((rep) => (
                                <tr key={rep.id} className="hover:bg-slate-50/80 transition">
                                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{rep.reportDate}</td>
                                  <td className="py-3 px-4 font-bold text-slate-900">{rep.locationName}</td>
                                  <td className="py-3 px-4 text-center font-mono text-slate-600">
                                    {rep.menReached} / {rep.womenReached} / {rep.childrenReached}
                                  </td>
                                  <td className="py-3 px-4 text-center font-bold text-slate-900">
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200 font-mono">
                                      {rep.totalReached}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span className="px-3 py-1 rounded-full bg-red-100 text-rccg-red font-black text-xs border border-red-200 font-mono shadow-2xs">
                                      ✨ {rep.soulsWonCount} Souls
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-slate-600 font-semibold">{rep.leaderName || 'Evangelism Team'}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* DEPARTMENTS TAB */}
            {activeTab === 'departments' && (
              <div className="space-y-6 max-w-6xl mx-auto">
                {/* DEPARTMENTS HEADER & CONTROL BAR */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <Building2 className="w-6 h-6 text-rccg-blue" />
                      <h2 className="text-xl font-bold text-slate-900">Parish Departments & Ministries</h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Configure operational units, assign Heads of Departments (HODs), and filter department member reports.
                    </p>
                  </div>

                  {departmentSubTab === 'departments-list' && (
                    <button
                      onClick={() => setShowAddSetupForm(!showAddSetupForm)}
                      className="flex items-center space-x-2 px-4 py-2.5 bg-rccg-blue hover:bg-blue-900 text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4 text-emerald-300" />
                      <span>{showAddSetupForm ? 'Close Add Form' : 'Add New Department'}</span>
                    </button>
                  )}
                </div>

                {/* DEPARTMENTS SUB-TAB NAVIGATION */}
                <div className="flex space-x-2 border-b border-slate-200 pb-2 overflow-x-auto">
                  <button
                    onClick={() => { setDepartmentSubTab('departments-list'); setShowAddSetupForm(false); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${departmentSubTab === 'departments-list' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Departments ({departments.length})</span>
                  </button>

                  <button
                    onClick={() => { setDepartmentSubTab('assign-hod'); setShowAddSetupForm(false); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${departmentSubTab === 'assign-hod' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                    <span>Assign Department Head (HOD)</span>
                  </button>

                  <button
                    onClick={() => { setDepartmentSubTab('department-report'); setShowAddSetupForm(false); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${departmentSubTab === 'department-report' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <Users className="w-4 h-4 text-amber-300" />
                    <span>Department Member Report & Filter</span>
                  </button>
                </div>

                {/* SUB-TAB 1: PARISH DEPARTMENTS LIST */}
                {departmentSubTab === 'departments-list' && (
                  <div className="space-y-6">
                    {showAddSetupForm && (
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4 animate-fadeIn">
                        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <PlusCircle className="w-5 h-5 text-rccg-blue" />
                          <span>Configure New Parish Department / Ministry</span>
                        </h3>
                        <form onSubmit={handleAddDepartment} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
                              <input
                                type="text"
                                required
                                value={newDepartmentName}
                                onChange={(e) => setNewDepartmentName(e.target.value)}
                                placeholder="e.g. Media & Technical Unit"
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">Department Code</label>
                              <input
                                type="text"
                                value={newDepartmentCode}
                                onChange={(e) => setNewDepartmentCode(e.target.value)}
                                placeholder="e.g. TEC-01 (Auto-generated if empty)"
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-mono focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">Head of Department (HOD)</label>
                              <select
                                value={newDepartmentHod}
                                onChange={(e) => setNewDepartmentHod(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
                              >
                                <option value="">-- Select HOD / Leader --</option>
                                {ministers.map((m) => (
                                  <option key={m.id} value={m.fullName}>
                                    {m.fullName} ({m.title})
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">Meeting Schedule</label>
                              <input
                                type="text"
                                value={newDepartmentSchedule}
                                onChange={(e) => setNewDepartmentSchedule(e.target.value)}
                                placeholder="e.g. Saturdays at 05:00 PM"
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">Brief Description / Mandate</label>
                              <input
                                type="text"
                                value={newDepartmentDescription}
                                onChange={(e) => setNewDepartmentDescription(e.target.value)}
                                placeholder="e.g. Sound engineering, live streaming, and media production."
                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end pt-2">
                            <button type="submit" className="px-6 py-2.5 bg-rccg-green text-white font-bold text-sm rounded-xl shadow hover:bg-emerald-700 transition cursor-pointer">
                              Save Department Setup
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="px-6 py-4 bg-slate-50 border-b flex justify-between items-center">
                        <div>
                          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">CONFIGURED PARISH DEPARTMENTS & DIRECTORATES</h3>
                          <p className="text-xs text-slate-500">Departments configured for workforce management and roster scheduling.</p>
                        </div>
                        <span className="px-3 py-1 bg-blue-100 text-rccg-blue rounded-full text-xs font-bold font-mono">
                          {departments.length} Units Active
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5">
                        {departments.map((dep) => {
                          const deptMembersCount = members.filter(m => m.assignedDepartment === dep.name).length;
                          return (
                            <div key={dep.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition space-y-3">
                              <div className="flex items-start justify-between">
                                <div className="flex items-center space-x-3">
                                  <div className="p-3 bg-rccg-blue text-white rounded-xl shadow-sm">
                                    <Users className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-bold text-slate-900">{dep.name}</h4>
                                    <span className="text-[11px] font-mono font-bold text-slate-500">Code: {dep.code}</span>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    Active Unit
                                  </span>
                                  <button
                                    onClick={() => handleStartEditDepartment(dep)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition border border-transparent hover:border-blue-200 cursor-pointer"
                                    title="Edit Department"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteDepartment(dep.id, dep.name)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition border border-transparent hover:border-red-200 cursor-pointer"
                                    title="Delete Department"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {dep.description && (
                                <p className="text-xs text-slate-600 line-clamp-2">{dep.description}</p>
                              )}

                              <div className="pt-2 border-t border-slate-200/80 grid grid-cols-3 gap-2 text-xs">
                                <div>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Head of Dept (HOD)</span>
                                  <span className="font-semibold text-slate-800">{dep.headOfDepartment || 'Unassigned'}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Meeting Schedule</span>
                                  <span className="font-semibold text-slate-800">{dep.meetingSchedule || 'Flexible'}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Assigned Members</span>
                                  <span className="font-bold text-rccg-blue">{deptMembersCount} Members</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: ASSIGN DEPARTMENT HEAD (HOD) */}
                {departmentSubTab === 'assign-hod' && (
                  <div className="space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                      <div className="flex items-center space-x-3 border-b pb-4">
                        <div className="p-3 bg-blue-100 text-rccg-blue rounded-xl">
                          <UserCheck className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">Assign & Update Department Head (HOD)</h3>
                          <p className="text-xs text-slate-500">Designate leaders/ministers as Head of Department for parish units.</p>
                        </div>
                      </div>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!assignHodDept || !assignHodPerson) {
                            showNotification('Please select both a Department and a Head of Department.', 'error');
                            return;
                          }
                          const targetDept = departments.find(d => d.name === assignHodDept || d.id === assignHodDept);
                          if (targetDept) {
                            try {
                              await api.put(`/Setup/departments/${targetDept.id}`, {
                                ...targetDept,
                                headOfDepartment: assignHodPerson
                              });
                            } catch { }
                          }
                          const matchedUser = users.find(u => u.fullName === assignHodPerson) || members.find(m => m.fullName === assignHodPerson);
                          if (matchedUser?.id) {
                            try {
                              await api.put(`/users/${matchedUser.id}/role`, { role: 'HOD' });
                              setUsers(prev => prev.map(u => u.id === matchedUser.id ? { ...u, role: 'HOD', mustChangePassword: true } : u));
                            } catch { }
                          }
                          setDepartments(prev => prev.map(d => {
                            if (d.name === assignHodDept || d.id === assignHodDept) {
                              return { ...d, headOfDepartment: assignHodPerson };
                            }
                            return d;
                          }));
                          showNotification(`Assigned "${assignHodPerson}" as HOD for "${assignHodDept}" and sent portal credentials!`);
                          setAssignHodPerson('');
                        }}
                        className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-200"
                      >
                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Select Department *</label>
                          <select
                            value={assignHodDept}
                            onChange={(e) => setAssignHodDept(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                          >
                            {departments.map((d) => (
                              <option key={d.id} value={d.name}>
                                {d.name} ({d.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Assign HOD Leader *</label>
                          <select
                            value={assignHodPerson}
                            onChange={(e) => setAssignHodPerson(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                          >
                            <option value="">-- Select Minister or Member --</option>
                            <optgroup label="Ordained Ministers / Pastors">
                              {ministers.map((m) => (
                                <option key={m.id} value={`${m.title} ${m.fullName}`}>
                                  {m.title} {m.fullName}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Parish Members & Workforce">
                              {members.map((mem) => (
                                <option key={mem.id} value={mem.fullName}>
                                  {mem.fullName} ({mem.role} - {mem.assignedDepartment || 'No Dept'})
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        <div className="flex items-end">
                          <button
                            type="submit"
                            className="w-full py-2.5 bg-rccg-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition cursor-pointer"
                          >
                            Confirm HOD Assignment
                          </button>
                        </div>
                      </form>

                      {/* CURRENT HOD ASSIGNMENT ROSTER TABLE */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Current Department HOD Summary</h4>
                        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-700 font-bold uppercase border-b border-slate-200">
                              <tr>
                                <th className="py-3 px-4">Department Name</th>
                                <th className="py-3 px-4">Code</th>
                                <th className="py-3 px-4">Head of Department (HOD)</th>
                                <th className="py-3 px-4">Meeting Schedule</th>
                                <th className="py-3 px-4 text-right">Quick Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                              {departments.map((d) => (
                                <tr key={d.id} className="hover:bg-slate-50">
                                  <td className="py-3 px-4 font-bold text-slate-900">{d.name}</td>
                                  <td className="py-3 px-4 font-mono font-bold text-slate-500">{d.code}</td>
                                  <td className="py-3 px-4 font-bold text-rccg-blue">
                                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-rccg-blue border border-blue-200">
                                      👑 {d.headOfDepartment || 'Unassigned'}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-slate-600">{d.meetingSchedule || 'Flexible'}</td>
                                  <td className="py-3 px-4 text-right">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAssignHodDept(d.name);
                                        setAssignHodPerson(d.headOfDepartment || '');
                                      }}
                                      className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                                    >
                                      Re-assign HOD
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 3: DEPARTMENT MEMBER REPORT & FILTER */}
                {departmentSubTab === 'department-report' && (
                  <div className="space-y-6">
                    {/* FILTER CONTROL BAR & STATS CARDS */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <Users className="w-5 h-5 text-amber-500" />
                            <span>Department Membership Filter & Personnel Report</span>
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">Filter by department to view member count breakdowns and personnel rosters.</p>
                        </div>

                        <div className="flex items-center space-x-3 w-full sm:w-auto">
                          <label className="text-xs font-bold text-slate-700 whitespace-nowrap">Filter Department:</label>
                          <select
                            value={selectedReportDept}
                            onChange={(e) => setSelectedReportDept(e.target.value)}
                            className="bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue cursor-pointer w-full sm:w-64"
                          >
                            <option value="All">All Parish Departments</option>
                            {departments.map((d) => (
                              <option key={d.id} value={d.name}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* SUMMARY METRIC CARDS */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-blue-50/60 p-4 rounded-2xl border border-blue-200 space-y-1">
                          <div className="text-[10px] font-bold text-rccg-blue uppercase tracking-wider">Active Units</div>
                          <div className="text-2xl font-black text-slate-900">{departments.length}</div>
                          <div className="text-[11px] text-slate-500 font-medium">Departments Configured</div>
                        </div>

                        <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-200 space-y-1">
                          <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Assigned Members</div>
                          <div className="text-2xl font-black text-emerald-900">
                            {selectedReportDept === 'All'
                              ? members.filter(m => !!m.assignedDepartment).length
                              : members.filter(m => m.assignedDepartment === selectedReportDept).length}
                          </div>
                          <div className="text-[11px] text-emerald-700 font-medium">
                            {selectedReportDept === 'All' ? 'In any department' : `In ${selectedReportDept}`}
                          </div>
                        </div>

                        <div className="bg-purple-50/60 p-4 rounded-2xl border border-purple-200 space-y-1">
                          <div className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">Workforce Personnel</div>
                          <div className="text-2xl font-black text-purple-900">
                            {selectedReportDept === 'All'
                              ? members.filter(m => m.role === 'Workforce' || m.role === 'Minister').length
                              : members.filter(m => m.assignedDepartment === selectedReportDept && (m.role === 'Workforce' || m.role === 'Minister')).length}
                          </div>
                          <div className="text-[11px] text-purple-700 font-medium">Workforce & Ministers</div>
                        </div>

                        <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-200 space-y-1">
                          <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Unassigned Members</div>
                          <div className="text-2xl font-black text-amber-900">
                            {members.filter(m => !m.assignedDepartment).length}
                          </div>
                          <div className="text-[11px] text-amber-700 font-medium">Awaiting Department</div>
                        </div>
                      </div>

                      {/* FILTERED DEPARTMENT PERSONNEL TABLE */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Personnel Roster — {selectedReportDept === 'All' ? 'All Departments' : selectedReportDept}
                          </h4>
                          <span className="text-xs text-slate-500 font-mono">
                            Showing {members.filter(m => selectedReportDept === 'All' || m.assignedDepartment === selectedReportDept).length} Members
                          </span>
                        </div>

                        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-700 font-bold uppercase border-b border-slate-200">
                              <tr>
                                <th className="py-3 px-4">Member Name</th>
                                <th className="py-3 px-4">Department</th>
                                <th className="py-3 px-4">Member Role</th>
                                <th className="py-3 px-4">Whatsapp / Phone</th>
                                <th className="py-3 px-4">Email</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                              {members
                                .filter(m => selectedReportDept === 'All' || m.assignedDepartment === selectedReportDept)
                                .map((m) => (
                                  <tr key={m.id} className="hover:bg-slate-50">
                                    <td className="py-3 px-4 font-bold text-slate-900 flex items-center space-x-2">
                                      <div className="w-7 h-7 rounded-full bg-rccg-blue text-white flex items-center justify-center font-bold text-[10px]">
                                        {m.surname[0]}{m.firstname[0]}
                                      </div>
                                      <div>
                                        <span>{m.fullName}</span>
                                        {m.isHod && <span className="ml-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">👑 HOD</span>}
                                      </div>
                                    </td>
                                    <td className="py-3 px-4 font-bold text-rccg-blue">
                                      {m.assignedDepartment ? (
                                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-rccg-blue border border-blue-200">
                                          {m.assignedDepartment}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400 italic">Unassigned</span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.role === 'Minister' ? 'bg-purple-100 text-purple-800' :
                                          m.role === 'Workforce' ? 'bg-emerald-100 text-emerald-800' :
                                            'bg-slate-100 text-slate-700'
                                        }`}>
                                        {m.role}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{m.whatsappNumber}</td>
                                    <td className="py-3 px-4 text-slate-600">{m.email}</td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SYSTEM SETUP TAB */}
            {activeTab === 'setup' && (currentUser?.role === 'SuperAdmin' || currentUser?.role === 'Pastor' || currentUser?.role === 'SystemAdmin' || currentUser?.role === 'Admin') && (
              <div className="space-y-6 max-w-6xl mx-auto">
                {/* SETUP HEADER & CONTROL BAR */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <Settings className="w-6 h-6 text-rccg-blue" />
                      <h2 className="text-xl font-bold text-slate-900">System Setup & Configuration</h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Manage Service Types, Offering Categories, and Parish Branding settings.
                    </p>
                  </div>

                  {setupSubTab === 'service-types' ? (
                    <button
                      onClick={() => setIsAddSetupModalOpen(true)}
                      className="flex items-center space-x-2 px-4 py-2.5 bg-rccg-blue hover:bg-blue-900 text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4 text-emerald-300" />
                      <span>Configure Service Type & Category</span>
                    </button>
                  ) : setupSubTab !== 'branding' ? (
                    <button
                      onClick={() => setShowAddSetupForm(!showAddSetupForm)}
                      className="flex items-center space-x-2 px-4 py-2.5 bg-rccg-blue hover:bg-blue-900 text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4 text-emerald-300" />
                      <span>{showAddSetupForm ? 'Close Add Form' : 'Add New Setup'}</span>
                    </button>
                  ) : null}
                </div>

                {/* SETUP SUB-TAB NAVIGATION */}
                <div className="flex space-x-2 border-b border-slate-200 pb-2 overflow-x-auto">
                  <button
                    onClick={() => { setSetupSubTab('service-types'); setShowAddSetupForm(false); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${setupSubTab === 'service-types' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Service Types Setup ({serviceTypes.length})</span>
                  </button>

                  <button
                    onClick={() => { setSetupSubTab('offering-categories'); setShowAddSetupForm(false); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${setupSubTab === 'offering-categories' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <DollarSign className="w-4 h-4" />
                    <span>Offering Categories ({offeringCategories.length})</span>
                  </button>

                  <button
                    onClick={() => { setSetupSubTab('branding'); setShowAddSetupForm(false); }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-2 whitespace-nowrap cursor-pointer ${setupSubTab === 'branding' ? 'bg-rccg-blue text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Parish Branding</span>
                  </button>
                </div>

                {/* SUB-TAB 1: SERVICE TYPES SETUP */}
                {setupSubTab === 'service-types' && (
                  <div className="space-y-6">
                    {/* SERVICE CATEGORIES DIRECTORY */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                      <div className="flex items-center justify-between mb-4 border-b pb-3">
                        <div>
                          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Parish Service Categories</h3>
                          <p className="text-xs text-slate-500">Categorize services by category parameters, schedules, and reporting rules.</p>
                        </div>
                        <button
                          onClick={() => setIsAddCategoryModalOpen(true)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-rccg-blue font-bold text-xs rounded-xl transition flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Service Category</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {serviceCategories.map((cat) => (
                          <div key={cat.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition flex flex-col justify-between group">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <h4 className="text-xs font-bold text-slate-900">{cat.name}</h4>
                                <div className="flex items-center space-x-1">
                                  <button
                                    onClick={() => handleStartEditServiceCategory(cat)}
                                    className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                                    title="Edit Category"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteServiceCategory(cat.id, cat.name)}
                                    className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                                    title="Delete Category"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-2">{cat.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* CONFIGURED SERVICE TYPES LIST */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="px-6 py-4 bg-slate-50 border-b flex justify-between items-center">
                        <div>
                          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configured Service Types</h3>
                          <p className="text-xs text-slate-500">Custom services configured for parish reporting.</p>
                        </div>
                        <button
                          onClick={() => setIsAddSetupModalOpen(true)}
                          className="px-4 py-2 bg-rccg-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Configure New Service Type</span>
                        </button>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {serviceTypes.map((st) => (
                          <div key={st.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 transition">
                            <div className="flex items-start space-x-3.5">
                              <div className={`p-3 rounded-2xl flex-shrink-0 ${st.category.includes('Sunday') ? 'bg-blue-100 text-blue-800' :
                                  st.category.includes('Midweek') ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                <Calendar className="w-5 h-5" />
                              </div>
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-sm font-bold text-slate-900">{st.name}</h4>
                                  {st.code && (
                                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono font-bold">
                                      {st.code}
                                    </span>
                                  )}
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-rccg-blue border border-blue-200">
                                    {st.category}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                                  {st.defaultDay && (
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-slate-400" />
                                      <span>{st.defaultDay} {st.defaultTime ? `• ${st.defaultTime}` : ''}</span>
                                    </span>
                                  )}
                                  {st.leadMinisterId && (
                                    <span>Leader: <strong className="text-slate-700">{st.leadMinisterId}</strong></span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 sm:self-center">
                              {st.trackAttendance && (
                                <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ✓ Attendance
                                </span>
                              )}
                              {st.trackOfferings && (
                                <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                  ✓ Offering
                                </span>
                              )}
                              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Active
                              </span>
                              <button
                                onClick={() => handleStartEditServiceType(st)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition border border-transparent hover:border-blue-200 cursor-pointer ml-1"
                                title="Edit Service Type"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteServiceType(st.id, st.name)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition border border-transparent hover:border-red-200 cursor-pointer"
                                title="Delete Service Type"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: OFFERING CATEGORIES SETUP */}
                {setupSubTab === 'offering-categories' && (
                  <div className="space-y-6">
                    {showAddSetupForm && (
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4 animate-fadeIn">
                        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <PlusCircle className="w-5 h-5 text-rccg-blue" />
                          <span>Add New Offering Category Setup</span>
                        </h3>
                        <form onSubmit={handleAddOfferingCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name</label>
                            <input
                              type="text"
                              required
                              value={newOfferingName}
                              onChange={(e) => setNewOfferingName(e.target.value)}
                              placeholder="e.g. Welfare & Mercy Fund"
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Category Code</label>
                            <input
                              type="text"
                              value={newOfferingCode}
                              onChange={(e) => setNewOfferingCode(e.target.value)}
                              placeholder="e.g. WLF-01 (Auto-generated if empty)"
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-mono focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                            />
                          </div>
                          <div className="flex items-end">
                            <button type="submit" className="w-full py-2.5 bg-rccg-green text-white font-bold text-sm rounded-xl shadow hover:bg-emerald-700 transition cursor-pointer">
                              Save Offering Category
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                      <div className="px-6 py-4 bg-slate-50 border-b flex justify-between items-center">
                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configured Offering Categories</h3>
                        <span className="text-xs text-slate-500 font-mono">{offeringCategories.length} Categories</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                        {offeringCategories.map((oc) => (
                          <div key={oc.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between group hover:border-emerald-300 transition">
                            <div className="flex items-center space-x-3">
                              <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
                                <DollarSign className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{oc.name}</h4>
                                <span className="text-[11px] font-mono text-slate-500">Code: {oc.code}</span>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Active
                              </span>
                              <button
                                onClick={() => handleStartEditOfferingCategory(oc)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition border border-transparent hover:border-blue-200 cursor-pointer"
                                title="Edit Category"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteOfferingCategory(oc.id, oc.name)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition border border-transparent hover:border-red-200 cursor-pointer"
                                title="Delete Category"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 3: PARISH BRANDING SETUP */}
                {setupSubTab === 'branding' && (
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                    <h3 className="text-lg font-bold text-slate-900 border-b pb-3 flex items-center space-x-2">
                      <Building2 className="w-5 h-5 text-rccg-blue" />
                      <span>Parish Identity & Base Currency Setup</span>
                    </h3>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          const res = await api.put<OrganizationSetting>('/Setup/organization', org);
                          if (res.success && res.data) {
                            setOrg(res.data);
                            showNotification('Parish Branding updated globally!');
                          } else {
                            showNotification(res.message || 'Failed to update Parish Branding.', 'error');
                          }
                        } catch {
                          showNotification('Failed to update Parish Branding.', 'error');
                        }
                      }}
                      className="space-y-6 max-w-2xl"
                    >
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Parish Name</label>
                        <input
                          type="text"
                          value={org.parishName}
                          onChange={(e) => setOrg({ ...org, parishName: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900"
                        />
                      </div>

                      {/* PARISH LOGO SELECTION AND UPLOAD */}
                      <div className="space-y-3">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Parish Logo & Emblem</label>

                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-5 rounded-2xl bg-slate-50 border border-slate-200">
                          {/* Logo Preview */}
                          <div className="flex-shrink-0">
                            <div className="w-20 h-20 rounded-2xl bg-white border border-slate-300 shadow-sm p-2 flex items-center justify-center overflow-hidden relative group">
                              {org.logoUrl ? (
                                <img src={org.logoUrl} alt="Parish Logo" className="w-full h-full object-contain" />
                              ) : (
                                <Building2 className="w-8 h-8 text-slate-400" />
                              )}
                            </div>
                          </div>

                          {/* Upload Actions & Direct Input */}
                          <div className="space-y-3 flex-1 w-full">
                            <div className="flex flex-wrap items-center gap-3">
                              <label className="px-4 py-2 bg-rccg-blue hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition flex items-center gap-2">
                                <Upload className="w-3.5 h-3.5 text-emerald-300" />
                                <span>Upload Image File</span>
                                <input
                                  type="file"
                                  accept="image/png, image/jpeg, image/webp, image/svg+xml"
                                  onChange={handleLogoFileUpload}
                                  className="hidden"
                                />
                              </label>

                              {org.logoUrl && (
                                <button
                                  type="button"
                                  onClick={() => setOrg({ ...org, logoUrl: '' })}
                                  className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>

                            <div className="relative">
                              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                <Link className="w-3.5 h-3.5" />
                              </div>
                              <input
                                type="text"
                                value={org.logoUrl}
                                onChange={(e) => setOrg({ ...org, logoUrl: e.target.value })}
                                placeholder="Or enter direct image URL (https://...)"
                                className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                              />
                            </div>
                            <p className="text-[11px] text-slate-500">Supports PNG, JPG, WebP, or SVG format (Max 5MB).</p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Base Currency</label>
                        <select
                          value={org.baseCurrency}
                          onChange={(e) => setOrg({ ...org, baseCurrency: e.target.value })}
                          className="w-full sm:w-1/2 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 cursor-pointer"
                        >
                          <option value="NGN">NGN (Nigerian Naira - ₦)</option>
                          <option value="USD">USD (US Dollar - $)</option>
                          <option value="GBP">GBP (British Pound - £)</option>
                          <option value="EUR">EUR (Euro - €)</option>
                        </select>
                      </div>

                      <div className="pt-4">
                        <button type="submit" className="px-8 py-3 bg-rccg-blue text-white text-sm font-bold rounded-xl shadow-md cursor-pointer">
                          Save Branding Settings
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* ---------------- MODAL 1: DETAILED SERVICE TYPE & CATEGORY SETUP POPUP ---------------- */}
        {isAddSetupModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8">
              {/* Modal Header */}
              <div className="rccg-gradient-header text-white px-6 py-5 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-white/10 rounded-xl">
                    <Calendar className="w-6 h-6 text-emerald-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Configure New Service Type & Category</h3>
                    <p className="text-xs text-slate-300">Set up custom parish services, schedules, and tracking parameters.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddSetupModalOpen(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form Content */}
              <form onSubmit={handleSaveServiceTypeModal} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                {/* SECTION 1: IDENTITY & CATEGORY */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b pb-2">
                    <Sliders className="w-3.5 h-3.5 text-rccg-blue" />
                    1. Service Identity & Category Assignment
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Service Type Name *</label>
                      <input
                        type="text"
                        required
                        value={modalServiceName}
                        onChange={(e) => setModalServiceName(e.target.value)}
                        placeholder="e.g. Covenant Hour of Prayer / Youth Vigil"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-700">Service Category *</label>
                        <button
                          type="button"
                          onClick={() => setIsAddCategoryModalOpen(true)}
                          className="text-[11px] font-bold text-rccg-blue hover:underline flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          <span>New Category</span>
                        </button>
                      </div>
                      <select
                        value={modalServiceCategory}
                        onChange={(e) => setModalServiceCategory(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue"
                      >
                        {serviceCategories.map((cat) => (
                          <option key={cat.id} value={cat.name}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Service Code / Tag</label>
                      <input
                        type="text"
                        value={modalServiceCode}
                        onChange={(e) => setModalServiceCode(e.target.value)}
                        placeholder="e.g. YTH-01 (Auto-generated if empty)"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Lead Minister</label>
                      <select
                        value={modalLeadMinister}
                        onChange={(e) => setModalLeadMinister(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800"
                      >
                        <option value="">-- Select Preacher/Minister (Optional) --</option>
                        {ministers.map((m) => (
                          <option key={m.id} value={m.fullName}>
                            {m.fullName} ({m.title})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: SCHEDULE & TIMING */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b pb-2">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    2. Default Schedule & Service Timing
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Default Service Day</label>
                      <select
                        value={modalDefaultDay}
                        onChange={(e) => setModalDefaultDay(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800"
                      >
                        <option value="Sunday">Sunday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Friday">Friday</option>
                        <option value="Saturday">Saturday</option>
                        <option value="First Sunday">First Sunday of Month</option>
                        <option value="First Friday">First Friday Vigil</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Default Start Time</label>
                      <input
                        type="text"
                        value={modalDefaultTime}
                        onChange={(e) => setModalDefaultTime(e.target.value)}
                        placeholder="e.g. 08:00 AM"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 3: METRICS TRACKING REQUIREMENTS */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b pb-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    3. Reporting & Audit Tracking Parameters
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <label className="flex items-center space-x-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={modalTrackAttendance}
                        onChange={(e) => setModalTrackAttendance(e.target.checked)}
                        className="w-4 h-4 rounded text-rccg-blue focus:ring-rccg-blue"
                      />
                      <span className="text-xs font-bold text-slate-800">Track Headcount (Men/Women/Children)</span>
                    </label>

                    <label className="flex items-center space-x-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={modalTrackOfferings}
                        onChange={(e) => setModalTrackOfferings(e.target.checked)}
                        className="w-4 h-4 rounded text-rccg-green focus:ring-rccg-green"
                      />
                      <span className="text-xs font-bold text-slate-800">Track Financial Offerings & Breakdown</span>
                    </label>
                  </div>
                </div>

                {/* SECTION 4: DESCRIPTION */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Description / Notes</label>
                  <textarea
                    rows={2}
                    value={modalDescription}
                    onChange={(e) => setModalDescription(e.target.value)}
                    placeholder="Additional information or guidelines for ushers recording this service..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                  />
                </div>

                {/* Modal Footer */}
                <div className="pt-4 border-t flex items-center justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setIsAddSetupModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-rccg-blue hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center space-x-2"
                  >
                    <Sparkles className="w-4 h-4 text-emerald-300" />
                    <span>Save Service Type Configuration</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ---------------- MODAL 2: INLINE ADD NEW SERVICE CATEGORY ---------------- */}
        {isAddCategoryModalOpen && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
              <div className="bg-rccg-blue text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-emerald-400" />
                  <span>Create New Service Category</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddCategoryModalOpen(false)}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveCategoryModal} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Youth Church & Teenagers"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Description</label>
                  <textarea
                    rows={2}
                    value={newCategoryDescription}
                    onChange={(e) => setNewCategoryDescription(e.target.value)}
                    placeholder="Brief scope of services under this category..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-medium text-slate-800"
                  />
                </div>

                <div className="pt-2 flex justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsAddCategoryModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-rccg-green text-white text-xs font-bold rounded-xl shadow"
                  >
                    Create Category
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* EDIT OFFERING CATEGORY MODAL */}
        {isEditOfferingModalOpen && editingOfferingCategory && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl relative animate-fadeIn">
              <button
                onClick={() => { setIsEditOfferingModalOpen(false); setEditingOfferingCategory(null); }}
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-blue-600" />
                  <span>Edit Offering Category</span>
                </h3>
                <p className="text-xs text-slate-500">Update category title and classification code.</p>
              </div>

              <form onSubmit={handleUpdateOfferingCategory} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={editOfferingName}
                    onChange={(e) => setEditOfferingName(e.target.value)}
                    placeholder="e.g. Welfare & Mercy Fund"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Code</label>
                  <input
                    type="text"
                    value={editOfferingCode}
                    onChange={(e) => setEditOfferingCode(e.target.value)}
                    placeholder="e.g. WLF-01"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => { setIsEditOfferingModalOpen(false); setEditingOfferingCategory(null); }}
                    className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* EDIT DEPARTMENT MODAL */}
        {isEditDepartmentModalOpen && editingDepartment && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative animate-fadeIn">
              <button
                onClick={() => { setIsEditDepartmentModalOpen(false); setEditingDepartment(null); }}
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-blue-600" />
                  <span>Edit Parish Department</span>
                </h3>
                <p className="text-xs text-slate-500">Update department details, leadership assignment, and schedule.</p>
              </div>

              <form onSubmit={handleUpdateDepartment} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
                    <input
                      type="text"
                      required
                      value={editDepartmentName}
                      onChange={(e) => setEditDepartmentName(e.target.value)}
                      placeholder="e.g. Media & Technical Unit"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Department Code</label>
                    <input
                      type="text"
                      value={editDepartmentCode}
                      onChange={(e) => setEditDepartmentCode(e.target.value)}
                      placeholder="e.g. TEC-01"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Head of Department (HOD)</label>
                    <select
                      value={editDepartmentHod}
                      onChange={(e) => setEditDepartmentHod(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
                    >
                      <option value="">-- Select HOD / Leader --</option>
                      {ministers.map((m) => (
                        <option key={m.id} value={m.fullName}>
                          {m.fullName} ({m.title})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Meeting Schedule</label>
                    <input
                      type="text"
                      value={editDepartmentSchedule}
                      onChange={(e) => setEditDepartmentSchedule(e.target.value)}
                      placeholder="e.g. Saturdays at 05:00 PM"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brief Description / Mandate</label>
                  <textarea
                    rows={2}
                    value={editDepartmentDescription}
                    onChange={(e) => setEditDepartmentDescription(e.target.value)}
                    placeholder="Sanctuary protocol, guest reception, etc."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                {/* EXECUTIVE COUNCIL & NOTIFICATION OFFICIALS */}
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <span>Executive Council &amp; Notification Recipients</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Officials whose emails receive alerts when new members register.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-rccg-blue text-[10px] font-bold font-mono">
                      {editDepartmentLeadershipCouncil.length} Assigned
                    </span>
                  </div>

                  {/* Add Executive Mini-form */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={newExecPersonName}
                        onChange={(e) => setNewExecPersonName(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      >
                        <option value="">-- Pick Member or Minister --</option>
                        <optgroup label="Ordained Ministers / Pastors">
                          {ministers.map((m) => (
                            <option key={m.id} value={`${m.title} ${m.fullName}`}>
                              {m.title} {m.fullName}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Parish Members">
                          {members.map((mem) => (
                            <option key={mem.id} value={mem.fullName}>
                              {mem.fullName} ({mem.email || 'No email'})
                            </option>
                          ))}
                        </optgroup>
                      </select>

                      <input
                        type="text"
                        value={newExecRoleTitle}
                        onChange={(e) => setNewExecRoleTitle(e.target.value)}
                        placeholder="e.g. Youth President, Secretary, Follow-up"
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAddExecutiveToDepartment}
                        className="px-3 py-1 bg-rccg-blue hover:bg-blue-900 text-white text-[11px] font-bold rounded-lg transition"
                      >
                        + Assign Executive
                      </button>
                    </div>
                  </div>

                  {/* Current Council List */}
                  {editDepartmentLeadershipCouncil.length > 0 ? (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {editDepartmentLeadershipCouncil.map((exec) => (
                        <div
                          key={exec.id || exec.name}
                          className="p-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{exec.name}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                {exec.roleTitle}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono truncate">
                              ✉ {exec.email} {exec.phone ? `• ☎ ${exec.phone}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveExecutiveFromDepartment(exec.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                            title="Remove Executive"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-2 text-center text-[11px] text-slate-400 italic bg-white rounded-xl border border-dashed border-slate-200">
                      No additional executives assigned yet. Notifications will route to HOD and fallback admin.
                    </div>
                  )}
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => { setIsEditDepartmentModalOpen(false); setEditingDepartment(null); }}
                    className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* EDIT SERVICE CATEGORY MODAL */}
        {isEditServiceCategoryModalOpen && editingServiceCategory && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl relative animate-fadeIn">
              <button
                onClick={() => { setIsEditServiceCategoryModalOpen(false); setEditingServiceCategory(null); }}
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-blue-600" />
                  <span>Edit Service Category</span>
                </h3>
                <p className="text-xs text-slate-500">Update category title and description.</p>
              </div>

              <form onSubmit={handleUpdateServiceCategory} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={editCategoryName}
                    onChange={(e) => setEditCategoryName(e.target.value)}
                    placeholder="e.g. Sunday Service"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Description</label>
                  <textarea
                    rows={2}
                    value={editCategoryDescription}
                    onChange={(e) => setEditCategoryDescription(e.target.value)}
                    placeholder="Brief description..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => { setIsEditServiceCategoryModalOpen(false); setEditingServiceCategory(null); }}
                    className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* EDIT SERVICE TYPE MODAL */}
        {isEditServiceTypeModalOpen && editingServiceType && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative animate-fadeIn">
              <button
                onClick={() => { setIsEditServiceTypeModalOpen(false); setEditingServiceType(null); }}
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-blue-600" />
                  <span>Edit Service Type Setup</span>
                </h3>
                <p className="text-xs text-slate-500">Configure parameters, default day, time, and tracking options.</p>
              </div>

              <form onSubmit={handleUpdateServiceType} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Service Name *</label>
                    <input
                      type="text"
                      required
                      value={editServiceName}
                      onChange={(e) => setEditServiceName(e.target.value)}
                      placeholder="e.g. Sunday 1st Service"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                    <select
                      value={editServiceCategory}
                      onChange={(e) => setEditServiceCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium text-slate-800"
                    >
                      {serviceCategories.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Code</label>
                    <input
                      type="text"
                      value={editServiceCode}
                      onChange={(e) => setEditServiceCode(e.target.value)}
                      placeholder="e.g. SUN-01"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Default Day</label>
                    <input
                      type="text"
                      value={editServiceDay}
                      onChange={(e) => setEditServiceDay(e.target.value)}
                      placeholder="e.g. Sunday"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Default Time</label>
                    <input
                      type="text"
                      value={editServiceTime}
                      onChange={(e) => setEditServiceTime(e.target.value)}
                      placeholder="e.g. 07:30 AM"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-6 pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editServiceTrackAttendance}
                      onChange={(e) => setEditServiceTrackAttendance(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs font-semibold text-slate-700">Track Attendance</span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editServiceTrackOfferings}
                      onChange={(e) => setEditServiceTrackOfferings(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs font-semibold text-slate-700">Track Offerings</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Notes</label>
                  <input
                    type="text"
                    value={editServiceDescription}
                    onChange={(e) => setEditServiceDescription(e.target.value)}
                    placeholder="Main Lord's Day Worship Services"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => { setIsEditServiceTypeModalOpen(false); setEditingServiceType(null); }}
                    className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ---------------- MODAL: ASSIGN FOLLOW-UP MINISTER ---------------- */}
        {assignModalCandidate && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
              <div className="bg-rccg-blue text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-emerald-300" />
                  <span>Assign Follow-up Minister</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setAssignModalCandidate(null)}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmAssignMinister} className="p-6 space-y-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-xs text-slate-500">Applicant Name</div>
                  <div className="text-sm font-bold text-slate-900">{assignModalCandidate.fullName}</div>
                  <div className="text-xs text-rccg-blue font-semibold mt-0.5">{assignModalCandidate.preferredDepartment}</div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Select Minister for Follow-up *</label>
                  <select
                    required
                    value={selectedMinisterIdToAssign}
                    onChange={(e) => setSelectedMinisterIdToAssign(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                  >
                    <option value="">-- Choose Minister --</option>
                    {ministers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} {m.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setAssignModalCandidate(null)}
                    className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white font-bold text-xs uppercase tracking-wider shadow-md transition"
                  >
                    Save Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ---------------- MODAL: MANAGE & UPLOAD CANDIDATE CERTIFICATES ---------------- */}
        {certModalCandidate && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
              <div className="bg-rccg-blue text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-emerald-300" />
                  <span>Verification Certificates - {certModalCandidate.fullName}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setCertModalCandidate(null)}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* CURRENT CERTIFICATES STATUS */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Uploaded Documents Status</h4>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800">Water Baptism Certificate:</span>
                      <span className="ml-2 font-mono text-slate-600">
                        {certModalCandidate.certificates.baptismCertName || 'Not Provided (Nullable)'}
                      </span>
                    </div>
                    {certModalCandidate.certificates.baptismCertName ? (
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">Uploaded ✓</span>
                    ) : (
                      <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded">Pending</span>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800">Believer's Class Certificate:</span>
                      <span className="ml-2 font-mono text-slate-600">
                        {certModalCandidate.certificates.believersCertName || 'Not Provided (Nullable)'}
                      </span>
                    </div>
                    {certModalCandidate.certificates.believersCertName ? (
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">Uploaded ✓</span>
                    ) : (
                      <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded">Pending</span>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800">Worker in Training Certificate:</span>
                      <span className="ml-2 font-mono text-slate-600">
                        {certModalCandidate.certificates.witCertName || 'Not Provided (Nullable)'}
                      </span>
                    </div>
                    {certModalCandidate.certificates.witCertName ? (
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">Uploaded ✓</span>
                    ) : (
                      <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded">Pending</span>
                    )}
                  </div>
                </div>

                {/* UPLOAD / UPDATE FORM FOR ADMIN */}
                <form onSubmit={handleUploadCandidateCert} className="border-t pt-4 space-y-4">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Upload / Replace Certificate Document</h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Certificate Type</label>
                      <select
                        value={newCertType}
                        onChange={(e) => setNewCertType(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                      >
                        <option value="baptismCertName">Water Baptism Certificate</option>
                        <option value="believersCertName">Believer's Class Certificate</option>
                        <option value="witCertName">Worker in Training Certificate</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Select File</label>
                      <input
                        type="file"
                        required
                        accept=".pdf,.png,.jpg,.jpeg"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setNewCertFileName(file.name);
                        }}
                        className="w-full text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-100 file:text-rccg-blue hover:file:bg-blue-200"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setCertModalCandidate(null)}
                      className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-md transition"
                    >
                      Save Certificate
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- MODAL: DEPARTMENT & LEADERSHIP ASSIGNMENT ---------------- */}
        {deptAssignModalMember && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
              <div className="bg-rccg-blue text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-300" />
                  <span>Department & Leadership Assignment</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setDeptAssignModalMember(null)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveDepartmentAndLeadership} className="p-6 space-y-5">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex justify-between items-center">
                  <div>
                    <div className="text-xs text-slate-500 uppercase font-bold tracking-wider">Selected Member</div>
                    <div className="text-base font-bold text-slate-900">{deptAssignModalMember.surname}, {deptAssignModalMember.firstname}</div>
                    <div className="text-xs text-slate-500 font-mono">{deptAssignModalMember.whatsappNumber}</div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${deptAssignModalMember.role === 'Minister' ? 'bg-purple-100 text-purple-800' :
                        deptAssignModalMember.role === 'Workforce' ? 'bg-blue-100 text-blue-800' :
                          'bg-slate-100 text-slate-700'
                      }`}>
                      {deptAssignModalMember.role}
                    </span>
                  </div>
                </div>

                {/* DEPARTMENT SELECTION */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Assigned Department *</label>
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-rccg-blue focus:outline-none"
                  >
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.name}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                {/* MAKE HOD TOGGLE */}
                <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/60 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <span>👑</span>
                      <span>Make Head of Department (HOD)</span>
                    </div>
                    <div className="text-[11px] text-amber-700 mt-0.5">Designates member as executive HOD over {selectedDept}</div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isHodToggle}
                      onChange={(e) => setIsHodToggle(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setDeptAssignModalMember(null)}
                    className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white font-bold text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
                  >
                    Save Assignment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ---------------- MODAL: ROLE ELEVATION & DEPARTMENT ASSIGNMENT ---------------- */}
        {roleAssignModalMember && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
              <div className="bg-rccg-blue text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-300" />
                  <span>Assign Department & Elevate Role</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setRoleAssignModalMember(null)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmRoleDepartmentAssignment} className="p-6 space-y-5">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex justify-between items-center">
                  <div>
                    <div className="text-xs text-slate-500 uppercase font-bold tracking-wider">Member Identity</div>
                    <div className="text-base font-bold text-slate-900">{roleAssignModalMember.surname} {roleAssignModalMember.firstname}</div>
                    <div className="text-xs text-slate-500 font-mono">{roleAssignModalMember.whatsappNumber}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-rccg-blue font-bold">🎂 Birthday</div>
                    <div className="text-xs font-bold text-slate-800">{roleAssignModalMember.dobMonth} {roleAssignModalMember.dobDay}</div>
                  </div>
                </div>

                {/* TARGET ROLE SELECTOR */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Select Elevated Role *</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setTargetRoleForMember('Member')}
                      className={`p-3 rounded-xl border text-xs font-bold transition cursor-pointer ${targetRoleForMember === 'Member' ? 'bg-blue-50 border-rccg-blue text-rccg-blue shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                    >
                      Parishioner
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetRoleForMember('Workforce')}
                      className={`p-3 rounded-xl border text-xs font-bold transition cursor-pointer ${targetRoleForMember === 'Workforce' ? 'bg-blue-50 border-rccg-blue text-rccg-blue shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                    >
                      Workforce
                    </button>

                    <button
                      type="button"
                      onClick={() => setTargetRoleForMember('Minister')}
                      className={`p-3 rounded-xl border text-xs font-bold transition cursor-pointer ${targetRoleForMember === 'Minister' ? 'bg-purple-50 border-purple-600 text-purple-900 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                    >
                      Parish Minister
                    </button>
                  </div>
                </div>

                {/* DEPARTMENT ASSIGNMENT SELECTOR (IF WORKFORCE OR MINISTER) */}
                {targetRoleForMember !== 'Member' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Assigned Department *</label>
                    <select
                      value={selectedDeptForMember}
                      onChange={(e) => setSelectedDeptForMember(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800"
                    >
                      <option value="Ushering & Protocol">Ushering & Protocol</option>
                      <option value="Choir & Praise Team">Choir & Praise Team</option>
                      <option value="Media & Technical Broadcast">Media & Technical Broadcast</option>
                      <option value="Sanitation & Environmental">Sanitation & Environmental</option>
                      <option value="Children & Youth Ministry">Children & Youth Ministry</option>
                      <option value="Evangelism & Follow-up">Evangelism & Follow-up</option>
                      <option value="Prayer & Intercession">Prayer & Intercession</option>
                      <option value="Mercy & Welfare Department">Mercy & Welfare Department</option>
                    </select>
                  </div>
                )}

                {/* ECCLESIASTICAL TITLE SELECTOR (IF MINISTER) */}
                {targetRoleForMember === 'Minister' && (
                  <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl space-y-2">
                    <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider">Ecclesiastical Minister Title *</label>
                    <select
                      value={selectedTitleForMinister}
                      onChange={(e) => setSelectedTitleForMinister(e.target.value)}
                      className="w-full bg-white border border-purple-300 rounded-xl px-4 py-2 text-xs font-bold text-purple-900"
                    >
                      <option value="Pastor">Pastor</option>
                      <option value="Minister">Minister</option>
                      <option value="Deacon">Deacon</option>
                      <option value="Deaconess">Deaconess</option>
                      <option value="Evangelist">Evangelist</option>
                      <option value="Brother">Brother</option>
                      <option value="Sister">Sister</option>
                      <option value="Mummy">Mummy</option>
                      <option value="Daddy">Daddy</option>
                    </select>
                    <p className="text-[11px] text-purple-700 italic">Elevating to Minister automatically adds this member to the Ministers Directory.</p>
                  </div>
                )}

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setRoleAssignModalMember(null)}
                    className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white font-bold text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
                  >
                    Confirm Role Elevation
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* GLOBAL FLOATING TOAST NOTIFICATION */}
        {notification && (
          <div className="fixed top-5 right-5 z-[250] max-w-md animate-slideIn">
            <div className={`py-3.5 px-5 rounded-2xl shadow-2xl text-white text-xs font-bold flex items-center space-x-3 border border-white/20 backdrop-blur-md ${notification.type === 'success' ? 'bg-emerald-600/95' : 'bg-red-600/95'
              }`}>
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-200 shrink-0" />
              )}
              <span className="flex-1 leading-snug">{notification.message}</span>
              <button
                type="button"
                onClick={() => setNotification(null)}
                className="p-1 hover:bg-white/20 rounded-lg text-white/80 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* REUSABLE CUSTOM CONFIRMATION ALERT MODAL */}
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[300] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden transform transition-all scale-100 my-auto">
              {/* Header / Accent Bar */}
              <div className={`p-6 text-center border-b flex flex-col items-center ${confirmModal.type === 'danger' ? 'bg-red-50 border-red-100' : 'bg-amber-50 border-amber-100'
                }`}>
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 shadow-sm ${confirmModal.type === 'danger' ? 'bg-red-100 text-rccg-red' : 'bg-amber-100 text-amber-700'
                  }`}>
                  {confirmModal.type === 'danger' ? (
                    <AlertTriangle className="w-7 h-7 text-rccg-red" />
                  ) : (
                    <AlertCircle className="w-7 h-7 text-amber-700" />
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {confirmModal.title}
                </h3>
              </div>

              {/* Content Body */}
              <div className="p-6 text-center">
                <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>

              {/* Modal Actions */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-sm"
                >
                  {confirmModal.cancelText || 'Cancel'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const action = confirmModal.onConfirm;
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    if (action) action();
                  }}
                  className={`px-5 py-2.5 rounded-xl text-white font-extrabold text-xs uppercase tracking-wider shadow-md transition flex items-center space-x-2 cursor-pointer ${confirmModal.type === 'danger'
                      ? 'bg-rccg-red hover:bg-red-800 focus:ring-2 focus:ring-red-500'
                      : 'bg-rccg-blue hover:bg-rccg-navy'
                    }`}
                >
                  <span>{confirmModal.confirmText || 'Confirm'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 1. ADD SPECIAL EVENT / NIGHT VIGIL MODAL */}
        {showAddNightVigilModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
              <div className="bg-gradient-to-r from-purple-900 to-indigo-950 text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-300" />
                  <span>+ Add Night Vigil / Special Event</span>
                </h3>
                <button onClick={() => setShowAddNightVigilModal(false)} className="text-purple-200 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Event Title *</label>
                  <input
                    type="text"
                    value={nightVigilTitle}
                    onChange={(e) => setNightVigilTitle(e.target.value)}
                    placeholder="e.g. Monthly Parish Night Vigil"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Event Date *</label>
                    <input
                      type="date"
                      value={nightVigilDate}
                      onChange={(e) => setNightVigilDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                    <input
                      type="text"
                      value={nightVigilTime}
                      onChange={(e) => setNightVigilTime(e.target.value)}
                      placeholder="e.g. 10:00 PM"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddNightVigilModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const activeDept = currentUser?.role === 'HOD' ? getHodDepartment(currentUser) : rosterSelectedDept;
                      const newAssignment = {
                        id: `d_nv_${Date.now()}`,
                        serviceDate: nightVigilDate,
                        serviceTypeName: `${nightVigilTitle} (${nightVigilTime}) - Special Event`,
                        departmentName: activeDept,
                        dutyRole: 'Night Vigil Ministration',
                        assignedPersonNames: [],
                        status: 'Draft'
                      };

                      setRosters(prev => {
                        const targetRoster = prev.find(r => r.departmentName === activeDept && r.monthYear === rosterSelectedMonth);
                        if (targetRoster) {
                          return prev.map(r => r.departmentName === activeDept && r.monthYear === rosterSelectedMonth ? { ...r, assignments: [...(r.assignments || []), newAssignment] } : r);
                        } else {
                          return [...prev, { id: `ros_${Date.now()}`, monthYear: rosterSelectedMonth, departmentName: activeDept, hodName: currentUser?.fullName || 'HOD', status: 'Draft', assignments: [newAssignment] }];
                        }
                      });

                      setShowAddNightVigilModal(false);
                      setRosterSuccessAlert(`Added "${nightVigilTitle}" for ${nightVigilDate} to monthly roster list!`);
                      setTimeout(() => setRosterSuccessAlert(null), 5000);
                    }}
                    className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shadow cursor-pointer"
                  >
                    Add Event to Roster
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. WHATSAPP & DOWNLOAD ROSTER EXPORT MODAL */}
        {showRosterExportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200">
              <div className="bg-gradient-to-r from-rccg-blue to-rccg-navy text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-emerald-300" />
                  <span>Export Duty Roster for WhatsApp Group Sharing</span>
                </h3>
                <button onClick={() => setShowRosterExportModal(false)} className="text-slate-300 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {(() => {
                const activeDept = currentUser?.role === 'HOD' ? getHodDepartment(currentUser) : rosterSelectedDept;
                const activeRoster = rosters.find(r => r.departmentName === activeDept && r.monthYear === rosterSelectedMonth);
                const assignments = activeRoster?.assignments || [];

                const formattedText = `=======================================\n` +
                  `📌 RCCG GLORIOUS CHURCH - MONTHLY DUTY ROSTER\n` +
                  `🏢 Department: ${activeDept}\n` +
                  `📅 Month: ${rosterSelectedMonth}\n` +
                  `👑 HOD: ${activeRoster?.hodName || currentUser?.fullName}\n` +
                  `STATUS: ${activeRoster?.status === 'Approved' ? 'PUBLISHED & APPROVED ✓' : 'DRAFT / SUBMITTED'}\n` +
                  `=======================================\n\n` +
                  (assignments.length === 0 ? "No specific assignments configured yet." : assignments.map((a: any) => {
                    let str = `🗓️ ${a.serviceDate} - ${a.serviceTypeName}\n`;
                    if (activeDept === 'Choir & Praise Team' && a.ministrationBreakdown) {
                      const mb = a.ministrationBreakdown;
                      if (mb.workersPraise?.length) str += ` ├ 🌅 Worker's P&W: ${mb.workersPraise.join(', ')}\n`;
                      if (mb.mainPraise?.length) str += ` ├ 🔥 Main P&W: ${mb.mainPraise.join(', ')}\n`;
                      if (mb.offering?.length) str += ` ├ 💸 Offering Ministration: ${mb.offering.join(', ')}\n`;
                      if (mb.thanksgiving?.length) str += ` └ 🙌 Thanksgiving Ministration: ${mb.thanksgiving.join(', ')}\n`;
                    } else {
                      str += ` └ 👤 Workers (${a.assignedPersonNames?.length || 0}): ${a.assignedPersonNames?.join(', ') || 'Unassigned'}\n`;
                    }
                    return str;
                  }).join('\n')) +
                  `\n=======================================\n` +
                  `God bless your service in His Vineyard! 🙏✨`;

                return (
                  <div className="p-6 space-y-4">
                    <p className="text-xs text-slate-500">
                      This formatted roster schedule can be copied and pasted directly into your department's WhatsApp group or saved as a document for members.
                    </p>

                    <div className="bg-slate-900 text-emerald-300 font-mono text-xs p-4 rounded-2xl border border-slate-800 h-64 overflow-y-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                      {formattedText}
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <button
                        type="button"
                        onClick={() => setShowRosterExportModal(false)}
                        className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Close
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(formattedText);
                          setRosterSuccessAlert("Formatted Duty Roster copied to clipboard! You can now paste directly into your WhatsApp group chat.");
                          setShowRosterExportModal(false);
                          setTimeout(() => setRosterSuccessAlert(null), 6000);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow flex items-center space-x-2 cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                        <span>Copy for WhatsApp</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* 3. EDIT MINISTRATION ROLE TITLE MODAL */}
        {editingRoleState && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Pencil className="w-4 h-4 text-amber-400" />
                  <span>Edit Ministration Role Title</span>
                </h3>
                <button onClick={() => setEditingRoleState(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Ministration Role Name *</label>
                  <input
                    type="text"
                    value={newRoleLabelInput}
                    onChange={(e) => setNewRoleLabelInput(e.target.value)}
                    placeholder="e.g. Praise & Worship (Special)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:bg-white focus:outline-rccg-blue"
                    autoFocus
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingRoleState(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newRoleLabelInput.trim()) return;
                      setRenamedRolesPerService(prev => ({
                        ...prev,
                        [editingRoleState.serviceId]: {
                          ...(prev[editingRoleState.serviceId] || {}),
                          [editingRoleState.roleKey]: newRoleLabelInput.trim()
                        }
                      }));
                      setRosterSuccessAlert(`Updated ministration role title to "${newRoleLabelInput.trim()}".`);
                      setEditingRoleState(null);
                      setTimeout(() => setRosterSuccessAlert(null), 4000);
                    }}
                    className="px-4 py-2 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold shadow cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. ADD CUSTOM MINISTRATION ROLE & MINISTER SELECTION MODAL */}
        {addingRoleServiceId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>Add Custom Ministration Role / Minister</span>
                </h3>
                <button onClick={() => setAddingRoleServiceId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Minister / Custom Role Title *</label>

                  {/* SELECT FROM MINISTER & MEMBER DROPDOWN ACROSS ALL DEPARTMENTS */}
                  <div className="space-y-2">
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          setNewRoleTitleInput(e.target.value);
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-rccg-blue cursor-pointer mb-2"
                    >
                      <option value="">-- Quick Pick Minister / Member --</option>
                      <optgroup label="Ordained Ministers / Pastors">
                        {ministers.map((m) => (
                          <option key={m.id} value={`Ministration by ${m.fullName}`}>
                            {m.fullName}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Ushering Department">
                        {members.filter(m => m.assignedDepartment === 'Ushering & Protocol').map((mem) => (
                          <option key={mem.id} value={`Preaching / Ministration by ${mem.fullName}`}>
                            {mem.fullName} (Ushering)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Choir & Music Ministry">
                        {members.filter(m => m.assignedDepartment === 'Choir & Praise Team').map((mem) => (
                          <option key={mem.id} value={`Special Ministration by ${mem.fullName}`}>
                            {mem.fullName} (Choir)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="All Parish Members (Any Department)">
                        {members.map((mem) => (
                          <option key={mem.id} value={`Ministration by ${mem.fullName}`}>
                            {mem.fullName} ({mem.assignedDepartment || 'General Member'})
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    <input
                      type="text"
                      value={newRoleTitleInput}
                      onChange={(e) => setNewRoleTitleInput(e.target.value)}
                      placeholder="Or type custom title e.g. Preaching / Special Duet Ministration"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:bg-white focus:outline-rccg-blue"
                      autoFocus
                    />
                    <p className="text-[11px] text-slate-500 italic">
                      Someone in Ushering, Choir, or any department can be picked to preach or minister on that service day.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddingRoleServiceId(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newRoleTitleInput.trim()) return;
                      const newKey = `custom_role_${Date.now()}`;
                      const newRoleObj = {
                        key: newKey,
                        label: newRoleTitleInput.trim(),
                        icon: '🎵',
                        color: 'border-indigo-200 bg-indigo-50/60 text-indigo-950'
                      };
                      setCustomRolesPerService(prev => ({
                        ...prev,
                        [addingRoleServiceId]: [...(prev[addingRoleServiceId] || []), newRoleObj]
                      }));
                      setRosterSuccessAlert(`Added ministration role "${newRoleTitleInput.trim()}".`);
                      setAddingRoleServiceId(null);
                      setNewRoleTitleInput('');
                      setTimeout(() => setRosterSuccessAlert(null), 4000);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow cursor-pointer"
                  >
                    Add Role Slot
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. EDIT SERVICE CARD TITLE MODAL */}
        {editingServiceId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Pencil className="w-4 h-4 text-blue-400" />
                  <span>Edit Service Title</span>
                </h3>
                <button onClick={() => setEditingServiceId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Service Card Title *</label>
                  <input
                    type="text"
                    value={newServiceTitleInput}
                    onChange={(e) => setNewServiceTitleInput(e.target.value)}
                    placeholder="e.g. Sunday Combined Praise Service (09:00 AM)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium focus:bg-white focus:outline-rccg-blue"
                    autoFocus
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingServiceId(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newServiceTitleInput.trim()) return;
                      setRenamedServices(prev => ({
                        ...prev,
                        [editingServiceId]: newServiceTitleInput.trim()
                      }));
                      setRosterSuccessAlert(`Updated service title to "${newServiceTitleInput.trim()}".`);
                      setEditingServiceId(null);
                      setNewServiceTitleInput('');
                      setTimeout(() => setRosterSuccessAlert(null), 4000);
                    }}
                    className="px-4 py-2 rounded-xl bg-rccg-blue hover:bg-rccg-navy text-white text-xs font-bold shadow cursor-pointer"
                  >
                    Save Title
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. PRINT PDF OFFICIAL ROSTER SCHEDULE MODAL (MATCHING IMAGE 1 EXACTLY) */}
        {showPrintPdfModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-200 my-8">

              {/* MODAL ACTION BAR */}
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between no-print">
                <div className="flex items-center space-x-2">
                  <Printer className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold">Official Printable Monthly Roster Schedule (PDF View)</h3>
                </div>
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print / Save PDF</span>
                  </button>
                  <button onClick={() => setShowPrintPdfModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* PRINTABLE DOCUMENT BODY (MATCHING IMAGE 1) */}
              <div className="p-8 space-y-6 bg-white text-slate-900 font-sans print-document-container">

                {/* THEME & MONTH CONTROL BAR FOR ADMIN */}
                <div className="no-print bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">Customize Monthly Roster Theme (Appears on Printable PDF):</label>
                  <input
                    type="text"
                    value={monthlyRosterTheme}
                    onChange={(e) => setMonthlyRosterTheme(e.target.value)}
                    placeholder="e.g. WORK IN THE SPIRIT (GALATIANS 5 VS 16)"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800"
                  />
                </div>

                {/* DOCUMENT HEADER */}
                <div className="text-center space-y-1.5 border-b-2 border-slate-900 pb-4">
                  <h1 className="text-lg font-black uppercase tracking-wide text-slate-900 underline underline-offset-4">
                    {org.parishName}
                  </h1>
                  <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-800 underline underline-offset-2">
                    MONTHLY SCHEDULE FOR WORKERS AND MINISTERS ({rosterSelectedMonth === '2026-10' ? 'OCTOBER, 2026' : rosterSelectedMonth})
                  </h2>
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900 italic mt-1">
                    THEME: {monthlyRosterTheme}
                  </h3>
                </div>

                {/* SCHEDULE TABLE MATCHING IMAGE 1 */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border-2 border-slate-900 text-center text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-900 uppercase font-black tracking-wider border-b-2 border-slate-900">
                        <th className="border-r-2 border-b-2 border-slate-900 p-2.5 w-16">DATE</th>
                        <th className="border-r-2 border-b-2 border-slate-900 p-2.5 w-32">ACTIVITY</th>
                        <th className="border-r-2 border-b-2 border-slate-900 p-2.5">COORDINATOR</th>
                        <th className="border-r-2 border-b-2 border-slate-900 p-2.5">USHER IN-CHARGE</th>
                        <th className="border-r-2 border-b-2 border-slate-900 p-2.5">PRAISE LEADER</th>
                        <th className="border-r-2 border-b-2 border-slate-900 p-2.5">OFFICIATING MINISTER</th>
                        <th className="border-2 border-slate-900 p-2.5">OPEN HEAVENS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y border-slate-900 font-bold">
                      {[
                        { id: 'srv1', serviceDate: '2026-10-04', serviceTypeName: 'SUNDAY SERVICE', dayName: 'Sunday' },
                        { id: 'srv2', serviceDate: '2026-10-04', serviceTypeName: 'SUNDAY SERVICE (2ND)', dayName: 'Sunday' },
                        { id: 'srv3', serviceDate: '2026-10-06', serviceTypeName: 'DIGGING DEEP', dayName: 'Tuesday' },
                        { id: 'srv4', serviceDate: '2026-10-08', serviceTypeName: 'FAITH CLINIC', dayName: 'Thursday' },
                        { id: 'srv5', serviceDate: '2026-10-11', serviceTypeName: 'SUNDAY SERVICE', dayName: 'Sunday' },
                        { id: 'srv6', serviceDate: '2026-10-11', serviceTypeName: 'SUNDAY SERVICE (2ND)', dayName: 'Sunday' },
                        { id: 'srv7', serviceDate: '2026-10-13', serviceTypeName: 'DIGGING DEEP', dayName: 'Tuesday' },
                        { id: 'srv8', serviceDate: '2026-10-15', serviceTypeName: 'FAITH CLINIC', dayName: 'Thursday' },
                        { id: 'srv9', serviceDate: '2026-10-16', serviceTypeName: 'VIGIL', dayName: 'Friday' },
                        { id: 'srv10', serviceDate: '2026-10-18', serviceTypeName: 'SUNDAY SERVICE', dayName: 'Sunday' },
                        { id: 'srv11', serviceDate: '2026-10-18', serviceTypeName: 'SUNDAY SERVICE (2ND)', dayName: 'Sunday' },
                        { id: 'srv12', serviceDate: '2026-10-25', serviceTypeName: 'SUNDAY SERVICE', dayName: 'Sunday' }
                      ]
                        .filter(s => !deletedServices.includes(s.id))
                        .map((srvRow) => {
                          const adminData = adminRosterScheduleData[srvRow.id] || {};
                          const isSunday = srvRow.dayName === 'Sunday';
                          const isVigil = srvRow.serviceTypeName.includes('VIGIL');

                          const formattedDate = srvRow.serviceDate.split('-').slice(1).reverse().join('/'); // e.g. 04/10

                          const rowTextColor = isSunday
                            ? 'text-red-700 font-extrabold'
                            : isVigil
                              ? 'text-purple-800 font-extrabold'
                              : 'text-slate-900 font-bold';

                          return (
                            <tr key={srvRow.id} className={`border-b border-slate-900 ${rowTextColor}`}>
                              <td className="border-r border-slate-900 p-2.5 font-mono">{formattedDate}</td>
                              <td className="border-r border-slate-900 p-2.5 uppercase">{renamedServices[srvRow.id] || srvRow.serviceTypeName}</td>
                              <td className="border-r border-slate-900 p-2.5 uppercase">{adminData.coordinator || 'BRO. PHILLIP'}</td>
                              <td className="border-r border-slate-900 p-2.5 uppercase">{adminData.usherInCharge || 'USHERS'}</td>
                              <td className="border-r border-slate-900 p-2.5 uppercase">{adminData.praiseLeader || 'CHOIR'}</td>
                              <td className="border-r border-slate-900 p-2.5 uppercase">{adminData.officiatingMinister || 'PST. ADETUNJI'}</td>
                              <td className="border-slate-900 p-2.5 uppercase">{adminData.openHeavensLeader || ''}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                {/* FOOTER SIGNATURES & NOTICE */}
                <div className="pt-6 border-t border-slate-300 flex justify-between items-center text-[11px] font-bold text-slate-600">
                  <div>Prepared by: Service Coordinator & HODs</div>
                  <div>Approved by: Pastor-in-Charge of Parish</div>
                </div>

              </div>
            </div>
          </div>
        )}
        {/* MOBILE BOTTOM NAVIGATION BAR (FIXED ON SMARTPHONES FOR PWA) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-white/10 text-white px-2 py-1.5 pb-safe flex items-center justify-around shadow-2xl">
          {/* Dashboard */}
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition min-h-[44px] ${activeTab === 'dashboard' ? 'text-emerald-400 bg-emerald-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
              }`}
            title="Dashboard"
          >
            <Church className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Dashboard</span>
          </button>

          {/* Service Reports */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'Pastor' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin' ||
            currentUser?.role === 'ServiceCoordinator' ||
            (currentUser?.role === 'HOD' && getHodDepartment(currentUser) === 'Ushering & Protocol')) && (
              <button
                onClick={() => setActiveTab('service-report')}
                className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition min-h-[44px] ${activeTab === 'service-report' ? 'text-emerald-300 bg-emerald-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                title="Service Reports"
              >
                <FileText className="w-5 h-5 mb-0.5" />
                <span className="text-[10px]">Reports</span>
              </button>
            )}

          {/* Events */}
          <button
            onClick={() => setActiveTab('events')}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition min-h-[44px] ${activeTab === 'events' ? 'text-amber-300 bg-amber-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
              }`}
            title="Events & Conferences"
          >
            <Calendar className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Events</span>
          </button>

          {/* Membership */}
          <button
            onClick={() => { setActiveTab('membership'); setUserSubTab('portal-users'); }}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition min-h-[44px] ${activeTab === 'membership' ? 'text-emerald-300 bg-emerald-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
              }`}
            title="Membership"
          >
            <UserCheck className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Members</span>
          </button>

          {/* Departments */}
          <button
            onClick={() => { setActiveTab('departments'); setDepartmentSubTab('departments-list'); }}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition min-h-[44px] ${activeTab === 'departments' ? 'text-indigo-300 bg-indigo-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
              }`}
            title="Departments"
          >
            <Building2 className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Depts</span>
          </button>

          {/* Users */}
          <button
            onClick={() => setActiveTab('users')}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition min-h-[44px] ${activeTab === 'users' ? 'text-sky-300 bg-sky-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
              }`}
            title={currentUser?.role === 'HOD' ? "Department Roles" : "Users"}
          >
            <Users className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">{currentUser?.role === 'HOD' ? 'Roles' : 'Users'}</span>
          </button>

          {/* Fellowship */}
          {(currentUser?.role === 'SuperAdmin' ||
            currentUser?.role === 'Pastor' ||
            currentUser?.role === 'SystemAdmin' ||
            currentUser?.role === 'Admin' ||
            (currentUser?.role === 'HOD' && (getHodDepartment(currentUser) === 'Follow-up & Welfare' || getHodDepartment(currentUser) === 'Evangelism & Outreach'))) && (
              <button
                onClick={() => setActiveTab('fellowship')}
                className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition min-h-[44px] ${activeTab === 'fellowship' ? 'text-teal-300 bg-teal-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                title="Fellowship & Outreach"
              >
                <HeartHandshake className="w-5 h-5 mb-0.5" />
                <span className="text-[10px]">Outreach</span>
              </button>
            )}

          {/* Setup */}
          {(currentUser?.role === 'SuperAdmin' || currentUser?.role === 'Pastor' || currentUser?.role === 'SystemAdmin' || currentUser?.role === 'Admin') && (
            <button
              onClick={() => setActiveTab('setup')}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition min-h-[44px] ${activeTab === 'setup' ? 'text-blue-300 bg-blue-500/20 font-extrabold' : 'text-slate-400 hover:text-slate-200'
                }`}
              title="System Setup"
            >
              <Settings className="w-5 h-5 mb-0.5" />
              <span className="text-[10px]">Setup</span>
            </button>
          )}
        </nav>

        {/* PWA Install Prompt Banner */}
        <PwaInstallPrompt />
      </div>
    </div>
  );
}
