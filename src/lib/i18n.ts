import { createContext, useContext, useState, createElement } from 'react'
import type { ReactNode } from 'react'

export type Lang = 'en' | 'mr'

const translations = {
  en: {
    // Tab bar / page titles
    home: 'Kaushal Transport',
    trips: 'Trips',
    expenses: 'Expenses',
    fleet: 'Fleet',
    more: 'More',

    // Home page
    income: 'Income',
    expenses_label: 'Expenses',
    netProfit: 'Net Profit',
    pending: 'Pending',
    cashFlow: 'Cash Flow',
    byVehicle: 'By Vehicle',
    profit: 'profit',
    addTrip: '+ Add Trip',
    addExpense: '+ Add Expense',
    noBackupYet: 'No backup yet — go to Settings to export one.',
    backupOld: 'Last backup {n} days ago. Export a backup in Settings.',
    emiDue: 'EMI for {name} due on {day} ({amount})',
    insuranceExpires: 'Insurance for {name} expires in {n} day(s)',
    insuranceExpired: 'Insurance for {name} expired',

    // Trips page
    allVehicles: 'All vehicles',
    allDrivers: 'All drivers',
    pendingOnly: 'Pending only',
    noCustomer: 'No customer',
    noTripsFound: 'No trips found',
    tapToAdd: 'Tap + to add your first trip',

    // TripForm
    addTrip_title: 'Add Trip',
    editTrip_title: 'Edit Trip',
    date: 'Date',
    vehicle: 'Vehicle *',
    selectVehicle: 'Select vehicle',
    driver: 'Driver',
    noDriver: 'No driver',
    customer: 'Customer',
    from: 'From',
    to_label: 'To',
    distanceKm: 'Distance (km)',
    totalFare: 'Total Fare (₹) *',
    received: 'Received (₹)',
    notes: 'Notes',
    saveChanges: 'Save Changes',
    saving: 'Saving…',

    // TripDetail
    vehicle_label: 'Vehicle',
    driver_label: 'Driver',
    route: 'Route',
    distance: 'Distance',
    totalFare_label: 'Total Fare',
    receivedAtBooking: 'Received at booking',
    pending_label: 'Pending',
    recordPayment: 'Record Payment',
    amount: 'Amount (₹)',
    paymentMode: 'Payment Mode',
    save: 'Save',
    cancel: 'Cancel',
    deleteTrip: 'Delete Trip',
    deleteTrip_confirm: 'Delete Trip?',
    deleteTrip_msg: 'This will permanently delete this trip and all its payment records.',

    // Expenses page
    allCategories: 'All categories',
    general: 'General',
    noExpenses: 'No expenses',
    tapToAddExpense: 'Tap + to add an expense',

    // ExpenseForm
    addExpense_title: 'Add Expense',
    editExpense_title: 'Edit Expense',
    vehicleOptional: 'Vehicle (optional)',
    generalAllVehicles: 'General / All vehicles',
    category: 'Category *',
    deleteExpense: 'Delete Expense',
    deleteExpense_confirm: 'Delete Expense?',
    deleteExpense_msg: 'This will permanently delete this expense.',

    // Fleet page
    assignDriver_btn: 'Assign Driver',
    vehicles_tab: 'Vehicles ({n})',
    drivers_tab: 'Drivers ({n})',
    noVehicles: 'No vehicles yet',
    addFirstVehicle: 'Add your first vehicle below',
    addVehicle: '+ Add Vehicle',
    noDrivers: 'No drivers yet',
    addFirstDriver: 'Add your first driver below',
    addDriver: '+ Add Driver',
    noDriverAssigned: 'No driver assigned',
    noVehicleAssigned: 'No vehicle assigned',

    // VehicleDetail
    currentDriver: 'Current Driver',
    monthlyEMI: 'Monthly EMI',
    insuranceExpiry: 'Insurance Expiry',
    monthlyPerformance: 'Monthly Performance',
    month: 'Month',
    assignmentHistory: 'Assignment History',
    noAssignments: 'No assignments yet',
    present: 'Present',
    changeDriverAssignment: 'Change Driver Assignment',
    unassigned: 'Unassigned',

    // VehicleForm
    addVehicle_title: 'Add Vehicle',
    editVehicle_title: 'Edit Vehicle',
    vehicleName: 'Vehicle Name *',
    regNumber: 'Registration Number *',
    type: 'Type',
    emiAmount: 'EMI Amount (₹)',
    emiDueDay: 'EMI Due Day',
    insuranceExpiryLabel: 'Insurance Expiry',
    removeVehicle: 'Remove Vehicle',
    removeVehicle_confirm: 'Remove Vehicle?',
    removeVehicle_msg: 'The vehicle will be hidden but historical data (trips, expenses) is preserved.',

    // DriverDetail
    currentVehicle: 'Current Vehicle',
    monthlySalary: 'Monthly Salary',
    thisMonthIncome: 'This Month (Income)',
    tripsThisMonth: 'Trips This Month',
    changeAssignment: 'Change Assignment',

    // DriverForm
    addDriver_title: 'Add Driver',
    editDriver_title: 'Edit Driver',
    fullName: 'Full Name *',
    phoneNumber: 'Phone Number',
    monthlySalaryLabel: 'Monthly Salary (₹)',
    removeDriver: 'Remove Driver',
    removeDriver_confirm: 'Remove Driver?',
    removeDriver_msg: 'The driver will be hidden but historical data (trips, assignments) is preserved.',

    // AssignDriver
    assignDriver_title: 'Assign Driver',
    selectDriver: 'Select driver',
    effectiveDate: 'Effective Date',
    assignNote: 'Any existing open assignment for this vehicle or driver will be automatically closed.',

    // More page
    reports: 'Reports',
    reportsDesc: 'Monthly, per-vehicle, pending',
    settings: 'Settings',
    settingsDesc: 'Backup, restore, data management',

    // Reports page
    monthly: 'Monthly',
    byVehicle_tab: 'Vehicle',
    byDriver: 'Driver',
    pendingTab: 'Pending',
    expensesByCategory: 'Expenses by Category',
    sixMonthOverview: '6-Month Overview',
    exportCSV: 'Export CSV',
    noData: 'No data for this month',
    allCollected: 'All collected!',
    noOutstanding: 'No outstanding amounts',

    // Settings page
    backupRestore: 'Backup & Restore',
    exportBackup: '📤 Export Backup',
    lastBackup: 'Last: {date}',
    lastBackupNever: 'Last: Never',
    importRestore: '📥 Import / Restore',
    importDesc: 'Select a .json backup file',
    appSection: 'App',
    version: 'Version',
    developerSection: 'Developer',
    addSampleData: '🌱 Add Sample Data',
    dangerZone: 'Danger Zone',
    wipeAllData: '🗑️ Wipe All Data',
    restoreBackup_confirm: 'Restore Backup?',
    restoreBackup_msg: 'This will replace ALL current data with: {summary}. This cannot be undone.',
    restore: 'Restore',
    restoring: 'Restoring…',
    wipeAll_confirm: 'Wipe All Data?',
    wipeAll_msg: 'This will permanently delete all vehicles, drivers, trips, expenses and payments. Make sure you have a backup.',
    wipeAll_btn: 'Yes, I understand',
    wipeAll_confirm2: 'Are you absolutely sure?',
    wipeAll_msg2: 'ALL data will be permanently deleted. There is no undo.',
    wipeAll_btn2: 'Delete Everything',
    exportedSuccess: 'Backup exported!',
    exportFailed: 'Export failed: ',
    invalidBackup: 'Invalid backup file: ',
    restoredSuccess: 'Backup restored successfully!',
    restoreFailed: 'Restore failed: ',
    dataWiped: 'All data wiped',
    sampleAdded: 'Sample data added!',
    language: 'Language',
    theme: 'Theme',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',

    // ConfirmDialog
    confirm: 'Confirm',
    cancel_btn: 'Cancel',
  },
  mr: {
    // Tab bar / page titles
    home: 'फ्लीट ट्रॅकर',
    trips: 'प्रवास',
    expenses: 'खर्च',
    fleet: 'वाहने',
    more: 'अधिक',

    // Home page
    income: 'उत्पन्न',
    expenses_label: 'खर्च',
    netProfit: 'निव्वळ नफा',
    pending: 'बाकी',
    cashFlow: 'रोख प्रवाह',
    byVehicle: 'वाहनानुसार',
    profit: 'नफा',
    addTrip: '+ प्रवास जोडा',
    addExpense: '+ खर्च जोडा',
    noBackupYet: 'बॅकअप नाही — सेटिंग्जमध्ये जा.',
    backupOld: 'शेवटचा बॅकअप {n} दिवसांपूर्वी.',
    emiDue: '{name} चा EMI {day} ला देय ({amount})',
    insuranceExpires: '{name} चा विमा {n} दिवसांत संपतो',
    insuranceExpired: '{name} चा विमा कालबाह्य',

    // Trips page
    allVehicles: 'सर्व वाहने',
    allDrivers: 'सर्व चालक',
    pendingOnly: 'फक्त बाकी',
    noCustomer: 'ग्राहक नाही',
    noTripsFound: 'प्रवास सापडला नाही',
    tapToAdd: '+ दाबून प्रवास जोडा',

    // TripForm
    addTrip_title: 'प्रवास जोडा',
    editTrip_title: 'प्रवास संपादित करा',
    date: 'तारीख',
    vehicle: 'वाहन *',
    selectVehicle: 'वाहन निवडा',
    driver: 'चालक',
    noDriver: 'चालक नाही',
    customer: 'ग्राहक',
    from: 'कुठून',
    to_label: 'कुठे',
    distanceKm: 'अंतर (किमी)',
    totalFare: 'एकूण भाडे (₹) *',
    received: 'मिळाले (₹)',
    notes: 'टीप',
    saveChanges: 'बदल जतन करा',
    saving: 'जतन होत आहे…',

    // TripDetail
    vehicle_label: 'वाहन',
    driver_label: 'चालक',
    route: 'मार्ग',
    distance: 'अंतर',
    totalFare_label: 'एकूण भाडे',
    receivedAtBooking: 'बुकिंगवर मिळाले',
    pending_label: 'बाकी',
    recordPayment: 'पेमेंट नोंदवा',
    amount: 'रक्कम (₹)',
    paymentMode: 'पेमेंट पद्धत',
    save: 'जतन करा',
    cancel: 'रद्द करा',
    deleteTrip: 'प्रवास हटवा',
    deleteTrip_confirm: 'प्रवास हटवायचा?',
    deleteTrip_msg: 'हा प्रवास आणि सर्व पेमेंट कायमचे हटवले जातील.',

    // Expenses page
    allCategories: 'सर्व श्रेण्या',
    general: 'सामान्य',
    noExpenses: 'खर्च नाही',
    tapToAddExpense: '+ दाबून खर्च जोडा',

    // ExpenseForm
    addExpense_title: 'खर्च जोडा',
    editExpense_title: 'खर्च संपादित करा',
    vehicleOptional: 'वाहन (पर्यायी)',
    generalAllVehicles: 'सामान्य / सर्व वाहने',
    category: 'श्रेणी *',
    deleteExpense: 'खर्च हटवा',
    deleteExpense_confirm: 'खर्च हटवायचा?',
    deleteExpense_msg: 'हा खर्च कायमचा हटवला जाईल.',

    // Fleet page
    assignDriver_btn: 'चालक नियुक्त करा',
    vehicles_tab: 'वाहने ({n})',
    drivers_tab: 'चालक ({n})',
    noVehicles: 'अद्याप वाहने नाहीत',
    addFirstVehicle: 'खाली पहिले वाहन जोडा',
    addVehicle: '+ वाहन जोडा',
    noDrivers: 'अद्याप चालक नाहीत',
    addFirstDriver: 'खाली पहिला चालक जोडा',
    addDriver: '+ चालक जोडा',
    noDriverAssigned: 'चालक नियुक्त नाही',
    noVehicleAssigned: 'वाहन नियुक्त नाही',

    // VehicleDetail
    currentDriver: 'सध्याचा चालक',
    monthlyEMI: 'मासिक EMI',
    insuranceExpiry: 'विमा समाप्ती',
    monthlyPerformance: 'मासिक कामगिरी',
    month: 'महिना',
    assignmentHistory: 'नियुक्ती इतिहास',
    noAssignments: 'अद्याप नियुक्ती नाही',
    present: 'सध्या',
    changeDriverAssignment: 'चालक बदला',
    unassigned: 'नियुक्त नाही',

    // VehicleForm
    addVehicle_title: 'वाहन जोडा',
    editVehicle_title: 'वाहन संपादित करा',
    vehicleName: 'वाहनाचे नाव *',
    regNumber: 'नोंदणी क्रमांक *',
    type: 'प्रकार',
    emiAmount: 'EMI रक्कम (₹)',
    emiDueDay: 'EMI देय दिवस',
    insuranceExpiryLabel: 'विमा समाप्ती',
    removeVehicle: 'वाहन काढा',
    removeVehicle_confirm: 'वाहन काढायचे?',
    removeVehicle_msg: 'वाहन लपवले जाईल पण ऐतिहासिक डेटा जतन राहील.',

    // DriverDetail
    currentVehicle: 'सध्याचे वाहन',
    monthlySalary: 'मासिक पगार',
    thisMonthIncome: 'या महिन्याचे उत्पन्न',
    tripsThisMonth: 'या महिन्याचे प्रवास',
    changeAssignment: 'नियुक्ती बदला',

    // DriverForm
    addDriver_title: 'चालक जोडा',
    editDriver_title: 'चालक संपादित करा',
    fullName: 'पूर्ण नाव *',
    phoneNumber: 'फोन नंबर',
    monthlySalaryLabel: 'मासिक पगार (₹)',
    removeDriver: 'चालक काढा',
    removeDriver_confirm: 'चालक काढायचा?',
    removeDriver_msg: 'चालक लपवला जाईल पण ऐतिहासिक डेटा जतन राहील.',

    // AssignDriver
    assignDriver_title: 'चालक नियुक्त करा',
    selectDriver: 'चालक निवडा',
    effectiveDate: 'प्रभावी तारीख',
    assignNote: 'या वाहनाची किंवा चालकाची कोणतीही उघडी नियुक्ती आपोआप बंद होईल.',

    // More page
    reports: 'अहवाल',
    reportsDesc: 'मासिक, वाहनानुसार, बाकी',
    settings: 'सेटिंग्ज',
    settingsDesc: 'बॅकअप, पुनर्संचय, डेटा व्यवस्थापन',

    // Reports page
    monthly: 'मासिक',
    byVehicle_tab: 'वाहन',
    byDriver: 'चालक',
    pendingTab: 'बाकी',
    expensesByCategory: 'श्रेणीनुसार खर्च',
    sixMonthOverview: '6 महिन्यांचा आढावा',
    exportCSV: 'CSV निर्यात करा',
    noData: 'या महिन्यात डेटा नाही',
    allCollected: 'सर्व गोळा झाले!',
    noOutstanding: 'कोणतीही थकबाकी नाही',

    // Settings page
    backupRestore: 'बॅकअप आणि पुनर्संचय',
    exportBackup: '📤 बॅकअप निर्यात करा',
    lastBackup: 'शेवटचे: {date}',
    lastBackupNever: 'शेवटचे: कधीच नाही',
    importRestore: '📥 आयात / पुनर्संचय',
    importDesc: '.json बॅकअप फाइल निवडा',
    appSection: 'ॲप',
    version: 'आवृत्ती',
    developerSection: 'डेव्हलपर',
    addSampleData: '🌱 नमुना डेटा जोडा',
    dangerZone: 'धोकादायक क्षेत्र',
    wipeAllData: '🗑️ सर्व डेटा मिटवा',
    restoreBackup_confirm: 'बॅकअप पुनर्संचय करायचा?',
    restoreBackup_msg: 'सध्याचा सर्व डेटा {summary} ने बदलला जाईल. हे पूर्ववत होणार नाही.',
    restore: 'पुनर्संचय',
    restoring: 'पुनर्संचय होत आहे…',
    wipeAll_confirm: 'सर्व डेटा मिटवायचा?',
    wipeAll_msg: 'सर्व वाहने, चालक, प्रवास, खर्च आणि पेमेंट कायमचे हटवले जातील.',
    wipeAll_btn: 'होय, मला समजले',
    wipeAll_confirm2: 'तुम्हाला खात्री आहे?',
    wipeAll_msg2: 'सर्व डेटा कायमचा हटवला जाईल.',
    wipeAll_btn2: 'सर्व हटवा',
    exportedSuccess: 'बॅकअप निर्यात झाले!',
    exportFailed: 'निर्यात अयशस्वी: ',
    invalidBackup: 'अवैध बॅकअप फाइल: ',
    restoredSuccess: 'बॅकअप यशस्वीरित्या पुनर्संचयित!',
    restoreFailed: 'पुनर्संचय अयशस्वी: ',
    dataWiped: 'सर्व डेटा मिटवला',
    sampleAdded: 'नमुना डेटा जोडला!',
    language: 'भाषा',
    theme: 'थीम',
    themeSystem: 'सिस्टम',
    themeLight: 'प्रकाश',
    themeDark: 'गडद',

    // ConfirmDialog
    confirm: 'पुष्टी करा',
    cancel_btn: 'रद्द करा',
  },
} as const

export type TranslationKey = keyof typeof translations.en

interface LangContextValue {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
  appName: string
  setAppName: (name: string) => void
}

const DEFAULT_APP_NAME = 'Kaushal Transport Services'

const LangContext = createContext<LangContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (key) => key,
  appName: DEFAULT_APP_NAME,
  setAppName: () => {},
})

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const stored = localStorage.getItem('lang')
    return stored === 'mr' ? 'mr' : 'en'
  })

  const [appName, setAppNameState] = useState<string>(() =>
    localStorage.getItem('appName') || DEFAULT_APP_NAME
  )

  function setLang(l: Lang) {
    localStorage.setItem('lang', l)
    setLangState(l)
  }

  function setAppName(name: string) {
    const trimmed = name.trim() || DEFAULT_APP_NAME
    localStorage.setItem('appName', trimmed)
    setAppNameState(trimmed)
    document.title = trimmed
  }

  function t(key: TranslationKey, vars?: Record<string, string | number>): string {
    let str: string = (translations[lang] as Record<string, string>)[key] ?? (translations.en as Record<string, string>)[key] ?? key
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v))
      }
    }
    return str
  }

  return createElement(LangContext.Provider, { value: { lang, setLang, t, appName, setAppName } }, children)
}

export function useLang() {
  return useContext(LangContext)
}
