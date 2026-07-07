import { Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import { useDynamicFavicon } from "./utils/useDynamicFavicon";
import { Toaster } from "react-hot-toast";
import AppLayout from "./layout/AppLayout";
import Login from "./Components/Auth/Login";
import NotFoundInApp from "./Components/NotFoundInApp";
import NotFoundPage from "./Components/404page";
import ScreenProtectedRoute from "./utils/ScreenProtectedRoute";
import { getFirstAccessibleRoute } from "./utils/getFirstAccessibleRoute";
import AuthProtectedRoute from "./utils/AuthProtectedRoute";
import { IndustryProvider } from "./Context/IndustryContext";
import ScrollToTop from "./pages/ScrollToTop.jsx";
import LandingLayout from "./Components/Landing/LandingLayout/LandingLayout";
import ServiceUnavailable from "./utils/ServiceUnavailable";
import { useFirebaseMessaging } from "./utils/useFirebaseMessaging";
import InstantTaskRerouting from "./Components/Landing/LandingPages/Blog/InstantTaskRerouting";
import IsolatingScopeCreep from "./Components/Landing/LandingPages/Blog/IsolatingScopeCreep";
import SubcontractorTaskAssignment from "./Components/Landing/LandingPages/Blog/SubcontractorTaskAssignment";
import SsoLogin from "./Components/Auth/SsoLogin.jsx";

// ─── Lazy-loaded components ───────────────────────────────────────────────────
const IndustryProfile = lazy(() => import("./pages/Admin/IndustryProfile"));
const Dashboard = lazy(() => import("./Components/Dashboard/Dashboard"));
const DashboardManagement = lazy(
  () => import("./Components/Dashboard/DashboardTab"),
);
const LandingPage = lazy(() => import("./pages/LandingPage"));
const Pricing = lazy(() => import("./pages/PricingPage"));
const IndustryCreate = lazy(() => import("./pages/IndustryCreate"));
const Modules = lazy(() => import("./Components/Settings/Modules"));
const EmployeeManagement = lazy(
  () => import("./Components/Employee/EmployeeTab"),
);
const EmployeePage = lazy(() => import("./Components/Employee/Employee"));
const LeadMangement = lazy(() => import("./Components/leads/LeadTab"));
const Leads = lazy(() => import("./Components/leads/Leads"));
const LeadReminder = lazy(() => import("./Components/leads/Leadreminder"));
const SaleManagement = lazy(() => import("./Components/Sale/SalesTab"));
const QuotationForm = lazy(
  () => import("./Components/Quotation/QuotationForm"),
);
const SalesOrderForm = lazy(() => import("./Components/Salesorder/Salesorder"));
const SalesOrderHistory = lazy(
  () => import("./Components/Salesorder/SaleorderHistory"),
);
const ProjectTab = lazy(() => import("./Components/Project/ProjectTab"));
const ProjectHome = lazy(() => import("./Components/Project/ProjectHome"));
const ProjectPage = lazy(() => import("./Components/Project/Project"));
const ProjectTasks = lazy(() => import("./Components/Project/ProjectTasks"));
const ProjectDetail = lazy(() => import("./Components/Project/ProjectDetail"));
const ProjectStatus = lazy(
  () => import("./Components/Project/ProjectStatus.jsx"),
);
const TaskStatus = lazy(() => import("./Components/Project/TaskStatus.jsx"));
const TaskPriority = lazy(
  () => import("./Components/Project/TaskPriority.jsx"),
);
const MyTasks = lazy(() => import("./Components/Project/MyTask"));
const TaskManagement = lazy(() => import("./Components/Task/TaskManagement"));
const TaskPage = lazy(() => import("./Components/Task/Task"));
const ExpenseManagement = lazy(() => import("./Components/Expense/ExpenseTab"));
const ExpensePage = lazy(() => import("./Components/Expense/Expense"));
const Brand = lazy(() => import("./Components/Product/Brand"));
const Category = lazy(() => import("./Components/Product/Category"));
const ProductManagement = lazy(() => import("./Components/Product/ProductTab"));
const ProductPage = lazy(() => import("./Components/Product/Product"));
const ContactManagement = lazy(
  () => import("./Components/Contact/ContactManagement"),
);
const ContactsCRMDashboard = lazy(() => import("./Components/Contact/Contact"));
const ActivitiesCRMDashboard = lazy(() => import("./Components/Activities"));
const StaticLogin = lazy(() => import("./pages/Admin/StaticLogin"));
const CreateIndustry = lazy(() => import("./pages/Admin/CreateIndustry"));
const InvoiceForm = lazy(() => import("./Components/Invoice/Invoice"));
const SignupPage = lazy(() => import("./pages/Admin/SignUp"));
const QuotationHistory = lazy(
  () => import("./Components/Quotation/QuotationHistory"),
);
const InvoiceHistory = lazy(
  () => import("./Components/Invoice/InvoiceHistory"),
);
const InvoicePayment = lazy(
  () => import("./Components/Invoice/InvoicePayment.jsx"),
);
const AdminTab = lazy(() => import("./pages/Admin/AdminTab"));
const AdminLayout = lazy(
  () => import("./Components/AdminDashboard/AdminLayout/AdminLayout"),
);
const AdminDashboard = lazy(
  () => import("./Components/AdminDashboard/AdminComponents/AdminDashboard"),
);
const Industry = lazy(
  () => import("./Components/AdminDashboard/AdminComponents/Basic"),
);
const IndustrySubscription = lazy(
  () =>
    import("./Components/AdminDashboard/AdminComponents/IndustrySubscription"),
);
const SubscriptionPlan = lazy(
  () => import("./Components/AdminDashboard/AdminComponents/SubscriptionPlan"),
);
const IndustryManagement = lazy(
  () => import("./Components/Settings/IndustryManagement"),
);
const IndustryTheme = lazy(() => import("./Components/Settings/IndustryTheme"));
const QuotationStatus = lazy(
  () => import("./Components/Quotation/QuotationStatus"),
);
const LeadStatus = lazy(() => import("./Components/leads/LeadStatus"));
const ReportTab = lazy(() => import("./Components/Report/ReportTab"));
const CustomReport = lazy(() => import("./Components/Report/Customreport"));
const Reports = lazy(() => import("./Components/Report/Reports"));
const Profile = lazy(() => import("./Components/Profile/profile.jsx"));
const AttendancePermission = lazy(
  () => import("./Components/Employee/AttendancePermission"),
);
const Department = lazy(() => import("./Components/Employee/Department"));
const Designation = lazy(() => import("./Components/Employee/Designation"));
const ManageBranch = lazy(() => import("./Components/Employee/ManageBranch"));
const LeaveAssignTab = lazy(
  () => import("./Payroll/Components/LeaveAssign/LeaveAssignTab"),
);
const LeaveCreate = lazy(
  () => import("./Payroll/Components/LeaveAssign/LeaveCreate"),
);
const LeaveAssign = lazy(
  () => import("./Payroll/Components/LeaveAssign/LeaveAssign"),
);
const LeaveBalance = lazy(
  () => import("./Payroll/Components/LeaveAssign/LeaveBalance"),
);
const HolidayCreate = lazy(
  () => import("./Payroll/Components/LeaveAssign/HolidayCreate"),
);
const HolidayAssign = lazy(
  () => import("./Payroll/Components/LeaveAssign/HolidayAssign"),
);
const ShiftTab = lazy(() => import("./Payroll/Components/Shift/ShiftTab"));
const Shift = lazy(() => import("./Payroll/Components/Shift/Shift"));
const AssignShift = lazy(
  () => import("./Payroll/Components/Shift/AssignShift"),
);
const AssignWeekOff = lazy(
  () => import("./Payroll/Components/Shift/AssignWeekOff"),
);
const ShiftAssignment = lazy(
  () => import("./Payroll/Components/Shift/ShiftAssignment"),
);
const ApproveRequest = lazy(
  () => import("./Payroll/Components/ApproveRequest/ApproveRequest"),
);
const AdminAllIncentive = lazy(
  () => import("./Components/Employee/AdminAllIncentive"),
);
const HrmsDashboard = lazy(
  () => import("./Components/Dashboard/HrmsDashboard"),
);
const BlogList = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BLOGS"),
);
const About = lazy(() => import("./pages/About"));
const BlogDetails = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BlogDetails"),
);
const Contact = lazy(() => import("./pages/Contact"));
const AdminLogin = lazy(
  () => import("./Components/AdminDashboard/AdminComponents/AdminLogin"),
);
const BestCRMSoftwareMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BestCRMSoftwareMadurai"),
);
const CRMSalesAutomationGuide = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMSalesAutomationGuide"),
);
const CustomerRetentionCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CustomerRetentionCRM"),
);
const MobileCRMEssential2025 = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MobileCRMEssential2025"),
);
const TopCRMIntegrationTools = lazy(
  () => import("./Components/Landing/LandingPages/Blog/TopCRMIntegrationTools"),
);
const LeadManagementCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/LeadManagementCRM"),
);
const SalesPipelineCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SalesPipelineCRM"),
);
const CRMDataAnalytics = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMDataAnalytics"),
);
const EmailMarketingIntegrationCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/EmailMarketingIntegrationCRM"),
);
const CRMSmallBusinesses = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMSmallBusinesses"),
);
const EnhanceCustomerServiceCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/EnhanceCustomerService"),
);
const SalesForecastingCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SalesForecastingCRM"),
);
const BoostTeamCollaborationCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BoostTeamCollaborationCRM"),
);
const CalculatingROIFromCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CalculatingROIFromCRM"),
);
const CRMAutomationWorkflows = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMAutomationWorkflows"),
);
const CustomerSegmentationStrategiesCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CustomerSegmentationStrategiesCRM"),
);
const CRMvsSpreadsheets = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMvsSpreadsheets"),
);
const BuildPowerfulCRMReportingDashboards = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BuildPowerfulCRMReportingDashboards"),
);
const CRMSecurityProtectingCustomerData = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMSecurityProtectingCustomerData"),
);
const CRMMigrationGuide = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMMigrationGuide"),
);
const AIPoweredCRMFeatures = lazy(
  () => import("./Components/Landing/LandingPages/Blog/AIPoweredCRMFeatures"),
);
const CRMCustomization = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMCustomization"),
);
const SocialMediaCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SocialMediaCRM"),
);
const CRMTraining = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMTraining"),
);
const CRMImplementationStrategy = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMImplementationStrategy"),
);
const CRMKPIsMetrics = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMKPIsMetrics"),
);
const CRMLeadScoring = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMLeadScoring"),
);
const OptimizeSalesFunnelCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/OptimizeSalesFunnelCRM"),
);
const CustomerLifecycleCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CustomerLifecycleCRM"),
);
const CRMStrategiesReduceChurn = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMStrategiesReduceChurn"),
);
const OmnichannelCRMStrategy = lazy(
  () => import("./Components/Landing/LandingPages/Blog/OmnichannelCRMStrategy"),
);
const PredictiveAnalyticsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/PredictiveAnalyticsCRM"),
);
const CRMChatbotIntegrationGuide = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMChatbotIntegrationGuide"),
);
const GenerativeAICRMFeatures = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/GenerativeAICRMFeatures"),
);
const RealEstateCRMFeatures = lazy(
  () => import("./Components/Landing/LandingPages/Blog/RealEstateCRMFeatures"),
);
const EducationCRMFeatures = lazy(
  () => import("./Components/Landing/LandingPages/Blog/EducationCRMFeatures"),
);
const CRMForHospitalsClinics = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMForHospitalsClinics"),
);
const CRMForManufacturingCompanies = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMForManufacturingCompanies"),
);
const CRMForRetailBusinesses = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMForRetailBusinesses"),
);
const CRMForFinancialServices = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMForFinancialServices"),
);
const WhyStartupsNeedCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/WhyStartupsNeedCRM"),
);
const HowToChooseRightCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/HowToChooseRightCRM"),
);
const CRMPricingGuide = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMPricingGuide"),
);
const CloudCRMvsOnPremise = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CloudCRMvsOnPremise"),
);
const OpenSourceCRMvsPaidCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/OpenSourceCRMvsPaidCRM"),
);
const CRMMaduraiGrowth = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMMaduraiGrowth"),
);
const CRMCaseStudy = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMCaseStudy"),
);
const CommonCRMMistakes = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CommonCRMMistakes"),
);
const CRMImplementationCost = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMImplementationCost"),
);
const BestCRMMadurai2025 = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BestCRMMadurai2025"),
);
const CRMTextileGarmentMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMTextileGarmentMadurai"),
);
const CRMTradingCompaniesMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMTradingCompaniesMadurai"),
);
const CRMFeaturesMaduraiSMEs = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMFeaturesMaduraiSMEs"),
);
const WhatsAppCRMMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/WhatsAppCRMMadurai"),
);
const AffordableCRMMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/AffordableCRMMadurai"),
);
const TamilLanguageCRMMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/TamilLanguageCRMMadurai"),
);
const JewelleryShopCRMMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/JewelleryShopCRMMadurai"),
);
const TopCRMVendorsMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/TopCRMVendorsMadurai"),
);
const CRMSoftwareComparison = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMSoftwareComparison"),
);
const MaduraiStartupsCRMDeals = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/MaduraiStartupsCRMDeals"),
);
const WhyMaduraiBusinessesSwitchingToCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/WhyMaduraiBusinessesSwitchingToCRM"),
);
const CRMMaduraiEducationBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMMaduraiEducationBlog"),
);
const CRMMaduraiTempleToTech = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMMaduraiTempleToTech"),
);
const CRMMaduraiRetailersVsSpreadsheets = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMMaduraiRetailersVsSpreadsheets"),
);
const CRMMaduraiHealthcareClinicBuyersGuide = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMMaduraiHealthcareClinicBuyersGuide"),
);
const CRMMaduraiROIGuide = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMMaduraiROIGuide"),
);
const CRMMaduraiB2BWholesaleDistributors = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMMaduraiB2BWholesaleDistributors"),
);
const CRMAcrossIndustriesMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMAcrossIndustriesMadurai"),
);
const CRMTamilSpeakingMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMTamilSpeakingMadurai"),
);
const CRMWhatsAppLeadTrackingMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMWhatsAppLeadTrackingMadurai"),
);
const CRMServiceBasedMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMServiceBasedMadurai"),
);
const CRMCloudBasedMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMCloudBasedMadurai"),
);
const CRMMobileFirstMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMMobileFirstMadurai"),
);
const CRMLocalSupportMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMLocalSupportMadurai"),
);
const BestCRMFreeTrialMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMFreeTrialMadurai"),
);
const CRMForManufacturingDistributorsMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMForManufacturingDistributorsMadurai"),
);
const BestCRMMaduraiUltimateGuide = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiUltimateGuide"),
);
const CRMRealEstateMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMRealEstateMadurai"),
);
const CRMOnboardingSupportMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMOnboardingSupportMadurai"),
);
const PurchaseForm = lazy(() => import("./Components/Purchase/PurchaseOrder"));
const PurchaseOrdersHistory = lazy(
  () => import("./Components/Purchase/PurchaseOrderHistory"),
);
const InvoiceStatus = lazy(() => import("./Components/Invoice/InvoiceStatus"));
const PaymentStatus = lazy(
  () => import("./Components/Salesorder/PaymentStatus"),
);
const SettingsTab = lazy(() => import("./Components/Settings/SettingsTab"));
const AvailableStocks = lazy(
  () => import("./Components/Product/AvailableStocks"),
);
const IndustryBilling = lazy(
  () => import("./Components/AdminDashboard/AdminComponents/IndustryBilling"),
);
const Features = lazy(() => import("./pages/Features.jsx"));
const ProductInformation = lazy(() => import("./pages/ProductInformation.jsx"));
const WhyChooseUs = lazy(() => import("./pages/WhyChooseUs.jsx"));
const DamageReturnStock = lazy(
  () => import("./Components/Product/Damage&Return.jsx"),
);
const LeadsCalendar = lazy(() => import("./Components/leads/leadcalender.jsx"));
const BestCRMMaduraiLeadGenerationConversion = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiLeadGenerationConversion.jsx"),
);
const BestCRMMaduraiAutomatedFollowups = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiAutomatedFollowups.jsx"),
);
const BestCRMMaduraiSalesTeams2025 = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiSalesTeams2025.jsx"),
);
const FieldSalesCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/FieldSalesCRM.jsx"),
);
const QuotationInvoiceCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/QuotationInvoiceCRM.jsx"),
);
const BestCRMMaduraiB2C = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiB2C.jsx"),
);
const BestCRMMaduraiSalesPipeline = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiSalesPipeline.jsx"),
);
const BestCRMMaduraiReporting = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiReporting.jsx"),
);
const PoRaise = lazy(() => import("./Components/Product/PoRaise.jsx"));
const PoList = lazy(() => import("./Components/Product/PoList.jsx"));
const EasyToUseCRMMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/EasyToUseCRMMadurai.jsx"),
);
const BestCRMMaduraiRetention = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiRetention.jsx"),
);
const BestCRMMaduraiMultiBranch = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiMultiBranch.jsx"),
);
const BestCRMMaduraiAfterSales = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiAfterSales.jsx"),
);
const BestCRMMaduraiFestiveSales = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiFestiveSales.jsx"),
);
const BestCRMMaduraiReferral = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiReferral.jsx"),
);
const EmployeeIncentive = lazy(
  () => import("./Components/Employee/EmployeeIncentive.jsx"),
);
const BestCRMMaduraiTelecalling = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiTelecalling.jsx"),
);
const ExcelToCRMMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/ExcelToCRMMadurai.jsx"),
);
const BestCRMMaduraiCustomerFeedback = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiCustomerFeedback.jsx"),
);
const BestCRMMaduraiSolopreneurs = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiSolopreneurs.jsx"),
);
const BestCRMMaduraiDigitalMarketing = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiDigitalMarketing.jsx"),
);
const BestCRMMaduraiTeamPerformance = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiTeamPerformance.jsx"),
);
const BestCRMMaduraiConstruction = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiConstruction.jsx"),
);
const EventManagementCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/EventManagementCRM.jsx"),
);
const LogisticsTransportCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/LogisticsTransportCRM.jsx"),
);
const EmployeeDashboard = lazy(
  () => import("./Components/Employee/EmployeeDashboard.jsx"),
);
const ActivityLog = lazy(() => import("./Components/ActivityLog/ActivityLog"));
const ActivityLogTab = lazy(
  () => import("./Components/ActivityLog/ActivityLogTab"),
);
const HrmsActivityLog = lazy(
  () => import("./Components/ActivityLog/HrmsActivityLog"),
);
const HolidayTemplateCreate = lazy(
  () => import("./Payroll/Components/LeaveAssign/HolidayTemplateCreate"),
);
const PayrollTab = lazy(
  () => import("./Payroll/Components/Payroll/PayrollTab"),
);
const ProcessPayroll = lazy(
  () => import("./Payroll/Components/Payroll/ProcessPayroll"),
);
const PayrollGroup = lazy(
  () => import("./Payroll/Components/Payroll/PayrollGroup"),
);
const AssignPayrollGroup = lazy(
  () => import("./Payroll/Components/Payroll/AssignPayrollGroup"),
);
const FinalizedPayrollDetails = lazy(
  () => import("./Payroll/Components/Payroll/FinalizedPayrollDetails"),
);
const CustomerCredit = lazy(
  () => import("./Components/Invoice/CustomerCredit"),
);
const Supplier = lazy(() => import("./Components/Invoice/Supplier"));
const BestCRMMaduraiLaunchBusiness = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiLaunchBusiness"),
);
const BestCRMMaduraiSocialLeads = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiSocialLeads"),
);
const BestCRMMaduraiRenewalSubscriptionTracking = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiRenewalSubscriptionTracking"),
);
const BestCRMMaduraiHotelsHospitality = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiHotelsHospitality"),
);
const BestCRMMaduraiComplaintEscalation = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiComplaintEscalation"),
);
const BestCRMMaduraiSalesManagerVisibility = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiSalesManagerVisibility"),
);
const BestCRMMaduraiRepeatCustomers = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiRepeatCustomers"),
);
const BestCRMMaduraiHomeServicesRepair = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiHomeServicesRepair"),
);
const BestCRMMaduraiTourism = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiTourism"),
);
const WomenEntrepreneursCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/WomenEntrepreneursCRM"),
);
const VoiceCallTamilCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/VoiceCallTamilCRM"),
);
const AutoDealershipCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/AutoDealershipCRM"),
);
const PeakSeasonCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/PeakSeasonCRM"),
);
const CAFirmsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CAFirmsCRM"),
);
const MaduraiSalesRepCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MaduraiSalesRepCRM"),
);
const TamilEnglishReportsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/TamilEnglishReportsCRM"),
);
const MaduraiBusinessesNationalCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MaduraiNationalCRM"),
);
const PrintingPackagingCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/PrintingPackagingCRM"),
);
const PharmaMedicalCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/PharmaMedicalCRM"),
);
const BestCRMMaduraiAffordable = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiAffordable"),
);
const BestCRMMaduraiMultiLocation = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiMultiLocation"),
);
const InteriorDesignArchitectCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/InteriorDesignArchitectCRM"),
);
const OfflineOnlineSyncCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/OfflineOnlineSyncCRM"),
);
const BirthdayAnniversaryCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BirthdayAnniversaryCRM"),
);
const Upgrade = lazy(() => import("./pages/UpgradePage"));
const EmployeeSalary = lazy(
  () => import("./Components/Employee/EmployeeSalary"),
);
const Asset = lazy(() => import("./Components/Asset/Asset"));
const PurchaseApproval = lazy(
  () => import("./Components/Purchase/PurchaseApproval"),
);
const ITSoftwareCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/ITSoftwareCRM"),
);
const GSTInvoiceCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/GSTInvoiceCRM"),
);
const StudentEnrollmentCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/StudentEnrollmentCRM"),
);
const JewelleryGoldShopCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/JewelleryGoldShopCRM"),
);
const RestaurantCateringCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/RestaurantCateringCRM"),
);
const SolarEnergyCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SolarEnergyCRM"),
);
const PropertyBuildersCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/PropertyBuildersCRM"),
);
const GymFitnessCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/GymFitnessCRM"),
);
const ImportExportCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/ImportExportCRM"),
);
const InsuranceCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/InsuranceCRM"),
);
const SalesCycleCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SalesCycleCRM"),
);
const WinBackCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/WinBackCRM"),
);
const SalesTargetsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SalesTargetsCRM"),
);
const TravelAgentCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/TravelAgentCRM"),
);
const BestCRMBeautySalonsSpasMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMBeautySalonsSpasMadurai"),
);
const AgricultureAgribusinessCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/AgricultureAgribusinessCRM"),
);
const LegalCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/LegalCRM"),
);
const MissedFollowUpsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MissedFollowUpsCRM"),
);
const HrmsReport = lazy(() => import("./Components/Report/HrmsReport"));
const HomePage = lazy(
  () => import("./Components/Landing/LandingPages/HomePage"),
);
const SchoolEducationCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SchoolEducationCRM"),
);
const BestCRMFranchisePartnersMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMFranchisePartnersMadurai"),
);
const BestCRMMaduraiRevenueDealTracking = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiRevenueDealTracking"),
);
const LandingAbout = lazy(
  () => import("./Components/Landing/LandingPages/LandingAbout"),
);
const LandingContact = lazy(
  () => import("./Components/Landing/LandingPages/LandingContact"),
);
const LandingTermsAndConditions = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingTermsAndConditions"),
);
const TwoWheelerCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/TwoWheelerCRM"),
);
const BestCRMMadurai = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BestCRMMadurai"),
);
const VendorSupplierCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/VendorSupplierCRM"),
);
const LandingServices = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingServices/LandingServices"),
);
const FreeLeadManagement = lazy(
  () => import("./Components/Landing/LandingPages/FreeLeadManagement"),
);
const DigitalTransformationCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/DigitalTransformationCRM"),
);
const BestCRMMaduraiRecoverLeads = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiRecoverLeads"),
);
const CompleteCRMGuideMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CompleteCRMGuideMadurai"),
);
const CRMByposs = lazy(
  () => import("./Components/Landing/LandingPages/CRMByposs"),
);
const RealTimeAlertsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/RealTimeAlertsCRM"),
);
const BestCRMMaduraiCustomerHistory = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiCustomerHistory"),
);
const SalesVisibilityTeamTransparencyCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/SalesVisibilityTeamTransparencyCRM"),
);
const LowInvestmentHighROICRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/LowInvestmentHighROICRM"),
);
const AutomateDailyProcessesCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/AutomateDailyProcessesCRM"),
);
const BestCRMMaduraiCompetitiveAdvantage = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiCompetitiveAdvantage"),
);
const BypossVsTraditionalCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossVsTraditionalCRM"),
);
const BypassAllInOneCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypassAllInOneCRM"),
);
const BypossvsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossvsCRM"),
);
const BypossCRMERPHRMS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossCRMERPHRMS"),
);
const MaduraiStartupsBypassBusinessOS = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/MaduraiStartupsBypassBusinessOS"),
);
const BypossLeadAutomationMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypossLeadAutomationMadurai"),
);
const BypossBusinessOSvsTradtionalERP = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypossBusinessOSvsTradtionalERP"),
);
const BypassDigitalTransformationMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypassDigitalTransformationMadurai"),
);
const BypossCRMSmallBusiness = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossCRMSmallBusiness"),
);
const FutureOfCRMByposs = lazy(
  () => import("./Components/Landing/LandingPages/Blog/FutureOfCRMByposs"),
);
const BypassTransformationMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypassTransformationMadurai"),
);
const BypassRoleBasedAccessControl = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypassRoleBasedAccessControl"),
);
const ManageMultiBranchBypassCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ManageMultiBranchBypassCRM"),
);
const BypassWorkflowAutomationEngine = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypassWorkflowAutomationEngine"),
);
const BusinessIntelligenceDashboardsByposs = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BusinessIntelligenceDashboardsByposs"),
);
const BypossCRMIntegration = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossCRMIntegration"),
);
const CloudSaaSFutureIndianBusinesses = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CloudSaaSFutureIndianBusinesses"),
);
const BoostEmployeeProductivityBypossHRMS = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BoostEmployeeProductivityBypossHRMS"),
);
const PaymentMode = lazy(() => import("./Components/Expense/PaymentMode"));
const LandingPricing = lazy(
  () => import("./Components/Landing/LandingPages/LandingPricing"),
);
const TrackCashFlowProfitBypassFinance = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/TrackCashFlowProfitBypassFinance"),
);
const WarehouseInventoryAutomationByposs = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/WarehouseInventoryAutomationByposs"),
);
const BestCRMMaduraiAIDrivenBusinessDecisions = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiAIDrivenBusinessDecisions"),
);
const BypossVsMultipleSoftware = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypossVsMultipleSoftware"),
);
const BestCRMMaduraiAutomate = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BestCRMMaduraiAutomate"),
);
const BypassCompleteBusinessEcosystemMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypassCompleteBusinessEcosystemMadurai"),
);
const SpreadsheetVsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SpreadsheetVsCRM"),
);
const SmallBusinessTechStack = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SmallBusinessTechStack"),
);
const BeyondPayrollHRMS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BeyondPayrollHRMS"),
);
const SalesAutomationStartups = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/SalesAutomationStartups"),
);
const IntegratedBusinessManagement = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/IntegratedBusinessManagement"),
);
const ZohoUnattendedAccessLogin = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ZohoUnattendedAccessLogin"),
);
const ZohoTeamViewerVsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/ZohoTeamViewerVsCRM"),
);
const ZohoLoginAssistWorkflow = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ZohoLoginAssistWorkflow"),
);
const ModernBusinessGrowthStack = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ModernBusinessGrowthStack"),
);
const MaximizingROIWithCRMTools = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/MaximizingROIWithCRMTools"),
);
const BlueprintScalableGrowthCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BlueprintScalableGrowthCRM"),
);
const LeadsToLoyaltyCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/LeadsToLoyaltyCRM"),
);
const MaduraiCRMSwitchGuide = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MaduraiCRMSwitchGuide"),
);
const BestBillingSoftwareMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BestBillingSoftwareMadurai"),
);
const AIInventoryManagementMadurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/AIInventoryManagementMadurai"),
);
const MaduraiRestaurantCloudKitchen = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/MaduraiRestaurantCloudKitchen"),
);
const MaduraiWholesalersERP = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MaduraiWholesalersERP"),
);
const AnnaNagarBoutiqueCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/AnnaNagarBoutiqueCRM"),
);
const RetailTrends2026Madurai = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/RetailTrends2026Madurai"),
);
const LandingCancellationRefundPolicy = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingCancellationRefundPolicy"),
);
const LandingPrivacyPolicy = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingPrivacyPolicy"),
);
const LandingCookiePolicy = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingCookiePolicy"),
);
const LandingTrustAndSecurity = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingTrustAndSecurity"),
);
const LandingDisclaimer = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingDisclaimer"),
);
const LandingPaymentPolicy = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingPaymentPolicy"),
);
const LandingShippingDeliveryPolicy = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingPolicies/LandingShippingDeliveryPolicy"),
);
const LandingCRM = lazy(
  () => import("./Components/Landing/LandingPages/LandingServices/LandingCRM"),
);
const LandingInventory = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingServices/LandingInventory"),
);
const LandingERP = lazy(
  () => import("./Components/Landing/LandingPages/LandingServices/LandingERP"),
);
const LandingFinance = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingServices/LandingFinance"),
);
const LandingHRMS = lazy(
  () => import("./Components/Landing/LandingPages/LandingServices/LandingHRMS"),
);
const LandingIndustry = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingServices/LandingIndustry"),
);
const LandingGrowthAutomation = lazy(
  () =>
    import("./Components/Landing/LandingPages/LandingServices/LandingGrowthAutomation"),
);
const LeadDashboard = lazy(() => import("./Components/leads/LeadDashboard"));
const Late = lazy(() => import("./Components/Settings/Late"));
const Attendance = lazy(
  () => import("./Payroll/Components/Attendance/Attendance"),
);
const AttendanceAdjustment = lazy(
  () => import("./Payroll/Components/Attendance/AttendanceAdjustment"),
);
const AttendanceCalendar = lazy(
  () => import("./Payroll/Components/Attendance/AttendanceCalendar"),
);
const AttendanceTab = lazy(
  () => import("./Payroll/Components/Attendance/AttendanceTab"),
);
const LeaveRequest = lazy(
  () => import("./Payroll/Components/Request/LeaveRequest"),
);
const AttendanceRequest = lazy(
  () => import("./Payroll/Components/Request/AttendanceRequest"),
);
const RequestTab = lazy(
  () => import("./Payroll/Components/Request/RequestTab"),
);
const AssetTab = lazy(() => import("./Components/Asset/AssetTab"));
const AttendanceStatus = lazy(
  () => import("./Components/Settings/AttendanceStatus"),
);
const MobileCamera = lazy(() => import("./pages/MobileCamera"));
const MobileCamDetection = lazy(() => import("./pages/MobileCamDetection"));
const EmployeeDocument = lazy(
  () => import("./Components/Employee/EmployeeDocument"),
);
const NotificationsPage = lazy(() => import("./layout/Notifications"));
const ChatHome = lazy(() => import("./Components/Project/ChatHome"));

const FootwearShopChecklist = lazy(
  () => import("./Components/Landing/LandingPages/Blog/FootwearShopChecklist"),
);
const SeamlessPaymentsPOS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SeamlessPaymentsPOS"),
);
const SupermarketFastBilling = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SupermarketFastBilling"),
);
const GSTBillingMaduraiStartups = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/GSTBillingMaduraiStartups"),
);
const LeakySalesFunnelCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/LeakySalesFunnelCRM"),
);
const WhatsAppCRMIntegration = lazy(
  () => import("./Components/Landing/LandingPages/Blog/WhatsAppCRMIntegration"),
);
const FieldServiceCRMOperations = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/FieldServiceCRMOperations"),
);
const MultiTenantCRMStartups = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MultiTenantCRMStartups"),
);
const AllInOneCRMHRMS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/AllInOneCRMHRMS"),
);
const FiveStarServiceCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/FiveStarServiceCRM"),
);
const ZeroTouchLeadManagement = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ZeroTouchLeadManagement"),
);
const FlexibleCRMNicheBusiness = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/FlexibleCRMNicheBusiness"),
);
const RealTimeRevenueForecasting = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/RealTimeRevenueForecasting"),
);
const GeotargetedCampaignsCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/GeotargetedCampaignsCRM"),
);
const BypassRetailChainEngine = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypassRetailChainEngine"),
);
const BypossMaduraiHRMS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossMaduraiHRMS"),
);
const BypossSupermarketPOS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossSupermarketPOS"),
);
const BypossFoodOutletPOS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossFoodOutletPOS"),
);
const FleetLogisticsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/FleetLogisticsCRM"),
);
const AgroProcessingCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/AgroProcessingCRM"),
);
const DairyFarmManagement = lazy(
  () => import("./Components/Landing/LandingPages/Blog/DairyFarmManagement"),
);
const MRPProductionTracking = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MRPProductionTracking"),
);
const BypassSteelScrapYardInventory = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BypassSteelScrapYardInventory"),
);
const HRMSProductivity = lazy(
  () => import("./Components/Landing/LandingPages/Blog/HRMSProductivity"),
);
const JewelryVesselBilling = lazy(
  () => import("./Components/Landing/LandingPages/Blog/JewelryVesselBilling"),
);
const TimberYardBilling = lazy(
  () => import("./Components/Landing/LandingPages/Blog/TimberYardBilling"),
);
const EnterpriseB2BPlatform = lazy(
  () => import("./Components/Landing/LandingPages/Blog/EnterpriseB2BPlatform"),
);
const B2BManufacturingCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/B2BManufacturingCRM"),
);
const AssetMisplacementCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/AssetMisplacementCRM"),
);
const VendorInvoicingAutomation = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/VendorInvoicingAutomation"),
);
const HighVelocityCloudPOS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/HighVelocityCloudPOS"),
);
const ConsolidatedBusinessSoftware = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ConsolidatedBusinessSoftware"),
);
const NoCodeBusinessAutomation = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/NoCodeBusinessAutomation"),
);
const IndustrialHRMS = lazy(
  () => import("./Components/Landing/LandingPages/Blog/IndustrialHRMS"),
);
const ChennaiTechAgencies = lazy(
  () => import("./Components/Landing/LandingPages/Blog/ChennaiTechAgencies"),
);
const LogisticsCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/LogisticsCRM"),
);
const SalemWholesalersBlog = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SalemWholesalersBlog"),
);
const TextileHubBlog = lazy(
  () => import("./Components/Landing/LandingPages/Blog/TextileHubBlog"),
);
const BypossMarketingBlog = lazy(
  () => import("./Components/Landing/LandingPages/Blog/BypossMarketingBlog"),
);
const MobileBillingCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/MobileBillingCRM"),
);
const SeparateCRMBillingCost = lazy(
  () => import("./Components/Landing/LandingPages/Blog/SeparateCRMBillingCost"),
);
const CustomOrderMilestoneTracking = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CustomOrderMilestoneTracking"),
);
const EliminatingDoubleDataEntry = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/EliminatingDoubleDataEntry"),
);
const BulkQuotationsDistributorBilling = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BulkQuotationsDistributorBilling"),
);
const CustomerProfilesCreditBillingLimits = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CustomerProfilesCreditBillingLimits"),
);
const LeadToGSTBillingWorkflowBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/LeadToGSTBillingWorkflowBlog"),
);
const EstimateToGSTInvoiceBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/EstimateToGSTInvoiceBlog"),
);
const SubscriptionBillingAutomation = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/SubscriptionBillingAutomation"),
);
const POSCheckoutSupplierAutomation = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/POSCheckoutSupplierAutomation"),
);
const BulkPricingClientContracts = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/BulkPricingClientContracts"),
);
const CRMCreditCapsPOSLock = lazy(
  () => import("./Components/Landing/LandingPages/Blog/CRMCreditCapsPOSLock"),
);
const OnSiteClientPaymentsCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/OnSiteClientPaymentsCRM"),
);
const PreventingAssetMisplacement = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/PreventingAssetMisplacement"),
);
const SecuringClientPortfoliosRBAC = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/SecuringClientPortfoliosRBAC"),
);
const ChatTab = lazy(() => import("./Components/Project/ChatTab"));
const AdminProfilePage = lazy(
  () => import("./Components/AdminDashboard/AdminComponents/AdminProfilePage"),
);
const ConstructionCRM = lazy(
  () => import("./Components/Landing/LandingPages/Blog/ConstructionCRM"),
);
const AgencyProjectTrackingCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/AgencyProjectTrackingCRM"),
);
const SyncLeadsAttendanceProjectBills = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/SyncLeadsAttendanceProjectBills"),
);
const ClientTimelineTaskDelegationBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ClientTimelineTaskDelegationBlog"),
);
const CRMHealthChecksB2BPortfoliosBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/CRMHealthChecksB2BPortfoliosBlog"),
);
const PreventingSalesRepDataExportBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/PreventingSalesRepDataExportBlog"),
);
const DelegatingProjectTasksExternalWorkersBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/DelegatingProjectTasksExternalWorkersBlog"),
);
const ActivityBasedDashboardsBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ActivityBasedDashboardsBlog"),
);
const ReusableProjectTaskChecklistsBlog = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ReusableProjectTaskChecklistsBlog"),
);
const PreventingEmployeeBurnout = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/PreventingEmployeeBurnout"),
);
const ClientLiveChecklistUpdates = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ClientLiveChecklistUpdates"),
);
const WhyChatAppsFailClientProjects = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/WhyChatAppsFailClientProjects"),
);
const LiveTeammateTaskSheets = lazy(
  () => import("./Components/Landing/LandingPages/Blog/LiveTeammateTaskSheets"),
);
const MultiTeammateTaskTemplates = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/MultiTeammateTaskTemplates"),
);
const SubTasksInternalApprovals = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/SubTasksInternalApprovals"),
);

const CreateAdmin = lazy(
  () => import("./Components/AdminDashboard/AdminComponents/CreateAdmin"),
);
const EmployeeTaskHistoryComplianceCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/EmployeeTaskHistoryComplianceCRM"),
);
const ReassigningTasksMedicalLeaveCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ReassigningTasksMedicalLeaveCRM"),
);
const OverdueTaskAlertsOperationsCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/OverdueTaskAlertsOperationsCRM"),
);
const ClientApprovalTaskChecklist = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ClientApprovalTaskChecklist"),
);
const ProjectProfitabilityWorkerHours = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ProjectProfitabilityWorkerHours"),
);
const MilestoneTaskDelegation = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/MilestoneTaskDelegation"),
);
const VerifyingRemoteTaskCompletion = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/VerifyingRemoteTaskCompletion"),
);
const DisconnectedAttendanceLogsMargins = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/DisconnectedAttendanceLogsMargins"),
);
const LiveAttendanceMetricsTaskAlerts = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/LiveAttendanceMetricsTaskAlerts"),
);
const MergedAttendanceTaskStreams = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/MergedAttendanceTaskStreams"),
);
const ShiftOverrunsUnbilledTasks = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ShiftOverrunsUnbilledTasks"),
);
const ContractorTaskAccessCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/ContractorTaskAccessCRM"),
);
const DisconnectedHRMSFragmentedCRM = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/DisconnectedHRMSFragmentedCRM"),
);
const AuditingUnderAllocatedLaborHours = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/AuditingUnderAllocatedLaborHours"),
);
const PreventingTaskUpdatesOutsideWorkplace = lazy(
  () =>
    import("./Components/Landing/LandingPages/Blog/PreventingTaskUpdatesOutsideWorkplace"),
);

// ─── Page skeleton shown while any lazy chunk loads ──────────────────────────
const PageSkeleton = () => (
  <div
    style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#f5f5f5",
    }}
  >
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          border: "4px solid #e0e0e0",
          borderTopColor: "var(--btn-bg, #1677ff)",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <p style={{ color: "#999", fontSize: 14, margin: 0 }}>Loading…</p>
    </div>
    <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
  </div>
);

const NotFound = () => <h2>404 – Page Not Found</h2>;

const App = () => {
  useDynamicFavicon();
  useFirebaseMessaging();
  useEffect(() => {
    const applyTheme = () => {
      const theme = JSON.parse(localStorage.getItem("industryTheme") || "null");
      if (!theme) return;

      const root = document.documentElement;
      root.style.setProperty("--sidebar-bg", theme.sidebarBgColor);
      root.style.setProperty("--sidebar-text", theme.sidebarTextColor);
      root.style.setProperty("--sidebar-active", theme.sidebarActiveColor);
      root.style.setProperty("--sidebar-hover", theme.sidebarHoverColor);
      root.style.setProperty("--btn-bg", theme.buttonBgColor);
      root.style.setProperty("--btn-text", theme.buttonTextColor);
      root.style.setProperty("--btn-hover", theme.buttonHoverColor);
    };

    applyTheme();

    window.addEventListener("theme-change", applyTheme);
    return () => window.removeEventListener("theme-change", applyTheme);
  }, []);

  // ✅ Industry Name Title
  useEffect(() => {
    const industryName = localStorage.getItem("industryName");

    if (industryName) {
      document.title = `${industryName} - CRM`;
    } else {
      document.title = "CRM";
    }
  }, []);

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          {/* Top-level login (outside layouts) */}
          <Route path="/login/*" element={<Navigate to="/login" replace />} />
          <Route
            path="/login"
            element={
              // Allow the post-purchase registration screen to render even
              // when a stale token is sitting in localStorage.  A pending
              // setupEmail in sessionStorage means the user just completed
              // payment and needs to set their name + password — sending
              // them to /app/dashboard at that moment is wrong.
              localStorage.getItem("token") &&
              !sessionStorage.getItem("setupEmail") ? (
                <Navigate to="/app/dashboard" replace />
              ) : (
                <Login />
              )
            }
          />
          <Route path="/sso-login" element={<SsoLogin />} /> 

          {/* 🔵 APP (DYNAMIC) */}
          <Route
            path="/app"
            element={
              <AuthProtectedRoute>
                <IndustryProvider
                  industryId={localStorage.getItem("industryId")}
                >
                  <AppLayout />
                </IndustryProvider>
              </AuthProtectedRoute>
            }
          >
            <Route path="profile" element={<Profile />} />
            <Route path="notifications" element={<NotificationsPage />} />

            <Route
              path="dashboard"
              element={
                <ScreenProtectedRoute screenName="Dashboard">
                  <DashboardManagement />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="hrmsdashboard" element={<HrmsDashboard />} />
            </Route>
            <Route
              index
              element={<Navigate to={getFirstAccessibleRoute()} replace />}
            />

            <Route
              path="lead-reminder"
              element={
                <ScreenProtectedRoute screenName="Lead Reminder">
                  <LeadReminder />
                </ScreenProtectedRoute>
              }
            />
            <Route
              path="contacts"
              element={
                <ScreenProtectedRoute screenName="Contacts">
                  <ContactManagement />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<ContactsCRMDashboard />} />
            </Route>
            <Route
              path="activities"
              element={
                <ScreenProtectedRoute screenName="Activities">
                  <ActivitiesCRMDashboard />
                </ScreenProtectedRoute>
              }
            />
            <Route
              path="modules"
              element={
                <ScreenProtectedRoute screenName="Modules">
                  <Modules />
                </ScreenProtectedRoute>
              }
            />

            <Route
              path="activitylog"
              element={
                <ScreenProtectedRoute screenName="Activity Log">
                  <ActivityLogTab />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<ActivityLog />} />
              <Route path="hrms" element={<HrmsActivityLog />} />
            </Route>

            <Route
              path="industry-management"
              element={<IndustryManagement />}
            />

            <Route path="industry-theme" element={<IndustryTheme />} />
            <Route
              path="employee"
              element={
                <ScreenProtectedRoute screenName="Employee">
                  <EmployeeManagement />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<EmployeeDashboard />} />
              <Route path="department" element={<Department />} />
              <Route path="designation" element={<Designation />} />
              <Route path="employee-document" element={<EmployeeDocument />} />
              {/* <Route
                path="attendance-permission"
                element={<AttendancePermission />}
              /> */}

              <Route path="incentive" element={<EmployeeIncentive />} />
              <Route path="allincentive" element={<AdminAllIncentive />} />
              <Route path="list" element={<EmployeePage />} />
              <Route path="employee-salary" element={<EmployeeSalary />} />
              <Route path="manage-branch" element={<ManageBranch />} />
            </Route>
            {/* <Route path="quotations" element={<QuotationForm />} />
          <Route path="salesorders" element={<SalesOrderForm />} />
          <Route path="invoices" element={<InvoiceForm />} /> */}
            <Route path="createindustry" element={<CreateIndustry />} />

            <Route path="chat" element={<ChatTab />}>
              <Route
                index
                element={
                  <ScreenProtectedRoute screenName="Projects">
                    <ChatHome />
                  </ScreenProtectedRoute>
                }
              />
              <Route
                path="chat"
                element={
                  <ScreenProtectedRoute screenName="Projects">
                    <ChatHome />
                  </ScreenProtectedRoute>
                }
              />
            </Route>

            <Route
              path="projects"
              element={
                <ScreenProtectedRoute screenName="Projects">
                  <ProjectTab />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<ProjectHome />} />{" "}
              {/* ← home tab (default) */}
              <Route path="projects" element={<ProjectPage />} />{" "}
              {/* ← projects tab */}
              <Route path="projecttasks" element={<ProjectTasks />} />{" "}
              {/* ← tasks tab */}
              <Route path="projectdetail" element={<ProjectDetail />} />
              <Route
                path="/app/projects/projectdetail/:projectId"
                element={<ProjectDetail />}
              />
              <Route path="mytasks" element={<MyTasks />} />
            </Route>
            <Route
              path="tasks"
              element={
                <ScreenProtectedRoute screenName="Task">
                  <TaskManagement />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<TaskPage />} />
            </Route>

            <Route
              path="asset"
              element={
                <ScreenProtectedRoute screenName="Asset">
                  <AssetTab />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<Asset />} />
            </Route>

            <Route
              path="expenses"
              element={
                <ScreenProtectedRoute screenName="Expenses">
                  <ExpenseManagement />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<ExpensePage />} />
            </Route>
            <Route
              path="sales"
              element={
                <ScreenProtectedRoute screenName="Sales">
                  <SaleManagement />
                </ScreenProtectedRoute>
              }
            >
              <Route path="proposal" element={<QuotationForm />} />
              <Route
                path="proposal-history"
                element={<QuotationHistory isHistory={true} />}
              />
              <Route
                path="sales-orders"
                element={<SalesOrderForm key="sales-orders" />}
              />
              <Route
                path="sales-orders-history"
                element={<SalesOrderHistory isHistory={true} />}
              />
              <Route path="sales-invoices" element={<InvoiceForm />} />
              <Route path="invoicepayment" element={<InvoicePayment />} />
              <Route path="credit" element={<CustomerCredit />} />
              <Route
                path="sales-invoices-history"
                element={<InvoiceHistory isHistory={true} />}
              />
              <Route path="sales-purchase-order" element={<PurchaseForm />} />
              <Route
                path="sales-purchase-order-history"
                element={<PurchaseOrdersHistory />}
              />
            </Route>

            <Route
              path="settings"
              element={
                <ScreenProtectedRoute screenName="Modules">
                  <SettingsTab />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<Modules />} />
              <Route path="modules" element={<Modules />} />
              <Route path="paystatus" element={<PaymentStatus />} />
              <Route path="invoicestatus" element={<InvoiceStatus />} />
              <Route path="quotationstatus" element={<QuotationStatus />} />
              <Route path="leadstatus" element={<LeadStatus />} />
              <Route path="projectstatus" element={<ProjectStatus />} />
              <Route path="taskstatus" element={<TaskStatus />} />
              <Route path="taskpriority" element={<TaskPriority />} />
              <Route path="paymentmode" element={<PaymentMode />} />
              {/* <Route path="late" element={<Late />} /> */}
            </Route>

            <Route
              path="reports"
              element={
                <ScreenProtectedRoute screenName="Reports">
                  <ReportTab />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<Reports />} /> {/* /app/reports */}
              <Route path="customreports" element={<CustomReport />} />
              <Route path="hrmsreports" element={<HrmsReport />} />
            </Route>

            <Route
              path="leads"
              element={
                <ScreenProtectedRoute screenName="Leads">
                  <LeadMangement />
                </ScreenProtectedRoute>
              }
            >
              {/* Default page */}
              <Route index element={<LeadDashboard />} />

              {/* Leads list page */}
              <Route path="list" element={<Leads />} />

              {/* Reminder page */}
              <Route path="reminder" element={<LeadReminder />} />
            </Route>

            <Route
              path="product"
              element={
                <ScreenProtectedRoute screenName="Products">
                  <ProductManagement />
                </ScreenProtectedRoute>
              }
            >
              <Route index element={<ProductPage />} />
              <Route path="brand" element={<Brand />} />
              <Route path="category" element={<Category />} />
              <Route path="availablestocks" element={<AvailableStocks />} />
              <Route path="damagereturnstock" element={<DamageReturnStock />} />
              <Route path="poraiseform" element={<PoRaise />} />
              <Route path="polist" element={<PoList />} />
              <Route path="supplier" element={<Supplier />} />
              <Route path="purchaseapproval" element={<PurchaseApproval />} />
            </Route>

            <Route path="attendance" element={<AttendanceTab />}>
              <Route path="attendance" element={<Attendance />} />
              <Route path="attendance-status" element={<AttendanceStatus />} />
              <Route path="calendar" element={<AttendanceCalendar />} />
            </Route>

            <Route path="request" element={<RequestTab />}>
              <Route path="leave-request" element={<LeaveRequest />} />

              <Route
                path="attendance-request"
                element={<AttendanceRequest />}
              />
            </Route>

            <Route path="leave" element={<LeaveAssignTab />}>
              <Route index element={<LeaveCreate />} />
              <Route path="create" element={<LeaveCreate />} />
              <Route path="assign" element={<LeaveAssign />} />
              <Route path="balance" element={<LeaveBalance />} />
              <Route path="holiday-create" element={<HolidayCreate />} />
              <Route path="holiday-assign" element={<HolidayAssign />} />
              <Route
                path="holidaytemplate-create"
                element={<HolidayTemplateCreate />}
              />
            </Route>

            <Route path="shift" element={<ShiftTab />}>
              <Route index element={<Shift />} />
              <Route path="assign-shift" element={<AssignShift />} />
              <Route path="week-off" element={<AssignWeekOff />} />
              <Route path="shift-assignment" element={<ShiftAssignment />} />
            </Route>
            <Route path="approve-request" element={<ApproveRequest />} />
            <Route path="payroll" element={<PayrollTab />}>
              <Route
                path="attendance-adjustment"
                element={<AttendanceAdjustment />}
              />
              <Route index element={<ProcessPayroll />} />
              <Route path="process-payroll" element={<ProcessPayroll />} />
              <Route path="payroll-group" element={<PayrollGroup />} />
              <Route
                path="assign-payroll-group"
                element={<AssignPayrollGroup />}
              />
              <Route
                path="finalized-payroll-details"
                element={<FinalizedPayrollDetails />}
              />
              <Route path="*" element={<NotFoundInApp />} />
            </Route>
            <Route path="*" element={<NotFoundInApp />} />
          </Route>

          <Route element={<LandingLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<LandingAbout />} />
            <Route path="/contact" element={<LandingContact />} />
            <Route path="/blogs" element={<BlogList />} />
            <Route path="/blogs/:slug" element={<BlogDetails />} />
            <Route
              path="/termsandconditions"
              element={<LandingTermsAndConditions />}
            />
            <Route
              path="/cancellationrefundpolicy"
              element={<LandingCancellationRefundPolicy />}
            />
            <Route path="/privacypolicy" element={<LandingPrivacyPolicy />} />
            <Route path="/cookiepolicy" element={<LandingCookiePolicy />} />
            <Route
              path="/trustandsecurity"
              element={<LandingTrustAndSecurity />}
            />
            <Route path="/disclaimer" element={<LandingDisclaimer />} />
            <Route path="/paymentpolicy" element={<LandingPaymentPolicy />} />
            <Route
              path="/shippingdeliverypolicy"
              element={<LandingShippingDeliveryPolicy />}
            />
            <Route
              path="/trustandsecurity"
              element={<LandingTrustAndSecurity />}
            />
            <Route path="/services" element={<LandingServices />} />
            <Route path="/crm" element={<LandingCRM />} />
            <Route path="/inventory" element={<LandingInventory />} />
            <Route path="/erp" element={<LandingERP />} />
            <Route path="/finance" element={<LandingFinance />} />
            <Route path="/hrms" element={<LandingHRMS />} />
            <Route path="/industry" element={<LandingIndustry />} />
            <Route
              path="/growthautomation"
              element={<LandingGrowthAutomation />}
            />
            <Route path="/pricing" element={<LandingPricing />} />
            <Route
              path="/freeleadmanagement"
              element={<FreeLeadManagement />}
            />
            <Route path="/crmbyposs" element={<CRMByposs />} />
            <Route path="/login" element={<StaticLogin />} />
            <Route path="/static/signup" element={<SignupPage />} />
            <Route path="/static/createindustry" element={<CreateIndustry />} />

            <Route
              path="/crm-lead-management"
              element={<LeadManagementCRM />}
            />
            <Route
              path="/best-crm-madurai"
              element={<BestCRMSoftwareMadurai />}
            />
            <Route
              path="/crm-sales-automation"
              element={<CRMSalesAutomationGuide />}
            />
            <Route
              path="/crm-customer-retention"
              element={<CustomerRetentionCRM />}
            />
            <Route
              path="/crm-pipeline-management"
              element={<SalesPipelineCRM />}
            />
            <Route path="/crm-data-analytics" element={<CRMDataAnalytics />} />
            <Route
              path="/crm-email-marketing"
              element={<EmailMarketingIntegrationCRM />}
            />
            <Route
              path="/mobile-crm-benefits"
              element={<MobileCRMEssential2025 />}
            />
            <Route
              path="/crm-integration-tools"
              element={<TopCRMIntegrationTools />}
            />
            <Route
              path="/crm-for-small-business"
              element={<CRMSmallBusinesses />}
            />
            <Route
              path="/crm-customer-service"
              element={<EnhanceCustomerServiceCRM />}
            />
            <Route path="/crm-forecasting" element={<SalesForecastingCRM />} />
            <Route
              path="/crm-team-collaboration"
              element={<BoostTeamCollaborationCRM />}
            />
            <Route path="/crm-roi-guide" element={<CalculatingROIFromCRM />} />
            <Route
              path="/crm-automation-workflows"
              element={<CRMAutomationWorkflows />}
            />
            <Route
              path="/crm-customer-segmentation"
              element={<CustomerSegmentationStrategiesCRM />}
            />
            <Route
              path="/crm-vs-spreadsheets"
              element={<CRMvsSpreadsheets />}
            />
            <Route
              path="/crm-reporting-dashboards"
              element={<BuildPowerfulCRMReportingDashboards />}
            />
            <Route
              path="/crm-security-best-practices"
              element={<CRMSecurityProtectingCustomerData />}
            />
            <Route
              path="/crm-migration-guide"
              element={<CRMMigrationGuide />}
            />
            <Route path="/crm-ai-features" element={<AIPoweredCRMFeatures />} />
            <Route
              path="/crm-customization-tips"
              element={<CRMCustomization />}
            />
            <Route
              path="/crm-social-media-integration"
              element={<SocialMediaCRM />}
            />
            <Route path="/crm-training-adoption" element={<CRMTraining />} />
            <Route
              path="/crm-implementation-strategy"
              element={<CRMImplementationStrategy />}
            />
            <Route path="/crm-kpi-metrics" element={<CRMKPIsMetrics />} />
            <Route path="/crm-lead-scoring" element={<CRMLeadScoring />} />
            <Route
              path="/crm-sales-funnel-optimization"
              element={<OptimizeSalesFunnelCRM />}
            />
            <Route
              path="/crm-customer-lifecycle-management"
              element={<CustomerLifecycleCRM />}
            />
            <Route
              path="/crm-churn-reduction-strategies"
              element={<CRMStrategiesReduceChurn />}
            />
            <Route
              path="/crm-omnichannel-strategy"
              element={<OmnichannelCRMStrategy />}
            />
            <Route
              path="/crm-predictive-analytics"
              element={<PredictiveAnalyticsCRM />}
            />
            <Route
              path="/crm-chatbot-integration"
              element={<CRMChatbotIntegrationGuide />}
            />

            <Route
              path="/crm-generative-ai"
              element={<GenerativeAICRMFeatures />}
            />
            <Route
              path="/crm-for-real-estate"
              element={<RealEstateCRMFeatures />}
            />
            <Route
              path="/crm-for-education-institutes"
              element={<EducationCRMFeatures />}
            />
            <Route
              path="/crm-for-hospitals-clinics"
              element={<CRMForHospitalsClinics />}
            />
            <Route
              path="/crm-for-manufacturing"
              element={<CRMForManufacturingCompanies />}
            />
            <Route
              path="/crm-for-retail-business"
              element={<CRMForRetailBusinesses />}
            />
            <Route
              path="/crm-for-financial-services"
              element={<CRMForFinancialServices />}
            />
            <Route path="/crm-for-startups" element={<WhyStartupsNeedCRM />} />
            <Route
              path="/how-to-choose-crm"
              element={<HowToChooseRightCRM />}
            />
            <Route path="/crm-pricing-guide" element={<CRMPricingGuide />} />
            <Route
              path="/cloud-vs-onpremise-crm"
              element={<CloudCRMvsOnPremise />}
            />
            <Route
              path="/open-source-vs-paid-crm"
              element={<OpenSourceCRMvsPaidCRM />}
            />
            <Route
              path="/crm-madurai-business-growth"
              element={<CRMMaduraiGrowth />}
            />
            <Route path="/crm-case-study" element={<CRMCaseStudy />} />
            <Route
              path="/common-crm-mistakes"
              element={<CommonCRMMistakes />}
            />
            <Route
              path="/crm-implementation-cost"
              element={<CRMImplementationCost />}
            />
            <Route
              path="/best-crm-software-madurai-2025"
              element={<BestCRMMadurai2025 />}
            />
            <Route
              path="/crm-for-textile-business-madurai"
              element={<CRMTextileGarmentMadurai />}
            />
            <Route
              path="/crm-for-trading-companies-madurai"
              element={<CRMTradingCompaniesMadurai />}
            />
            <Route
              path="/top-crm-features-madurai-smes"
              element={<CRMFeaturesMaduraiSMEs />}
            />
            <Route
              path="/crm-whatsapp-integration-madurai"
              element={<WhatsAppCRMMadurai />}
            />
            <Route
              path="/affordable-crm-madurai-small-business"
              element={<AffordableCRMMadurai />}
            />
            <Route
              path="/crm-tamil-language-support-madurai"
              element={<TamilLanguageCRMMadurai />}
            />
            <Route
              path="/crm-for-jewellery-shops-madurai"
              element={<JewelleryShopCRMMadurai />}
            />
            <Route
              path="/crm-vendor-comparison-madurai"
              element={<TopCRMVendorsMadurai />}
            />
            <Route
              path="/crm-comparison-madurai-entrepreneurs-2025"
              element={<CRMSoftwareComparison />}
            />
            <Route
              path="/madurai-startups-closing-deals-crm"
              element={<MaduraiStartupsCRMDeals />}
            />
            <Route
              path="/why-madurai-businesses-switching-to-crm"
              element={<WhyMaduraiBusinessesSwitchingToCRM />}
            />
            <Route
              path="/crm-education-coaching-madurai"
              element={<CRMMaduraiEducationBlog />}
            />
            <Route
              path="/crm-modernizing-madurai-business"
              element={<CRMMaduraiTempleToTech />}
            />
            <Route
              path="/madurai-retailers-crm-over-spreadsheets"
              element={<CRMMaduraiRetailersVsSpreadsheets />}
            />
            <Route
              path="/crm-healthcare-clinics-madurai-2025"
              element={<CRMMaduraiHealthcareClinicBuyersGuide />}
            />
            <Route
              path="/crm-roi-madurai-business-owner"
              element={<CRMMaduraiROIGuide />}
            />
            <Route
              path="/crm-features-b2b-wholesale-madurai"
              element={<CRMMaduraiB2BWholesaleDistributors />}
            />

            <Route
              path="/crm-onboarding-support-madurai"
              element={<CRMOnboardingSupportMadurai />}
            />
            <Route
              path="/crm-real-estate-agents-madurai-2025"
              element={<CRMRealEstateMadurai />}
            />
            <Route
              path="/best-crm-madurai-2025-ultimate-guide"
              element={<BestCRMMaduraiUltimateGuide />}
            />
            <Route
              path="/best-crm-madurai-manufacturing-distributors"
              element={<CRMForManufacturingDistributorsMadurai />}
            />
            <Route
              path="/best-crm-madurai-free-trial"
              element={<BestCRMFreeTrialMadurai />}
            />
            <Route
              path="/best-crm-madurai-customer-support"
              element={<CRMLocalSupportMadurai />}
            />
            <Route
              path="/best-crm-madurai-mobile-first"
              element={<CRMMobileFirstMadurai />}
            />
            <Route
              path="/best-crm-madurai-cloud-based"
              element={<CRMCloudBasedMadurai />}
            />
            <Route
              path="/best-crm-madurai-service-businesses"
              element={<CRMServiceBasedMadurai />}
            />
            <Route
              path="/best-crm-madurai-whatsapp-lead-tracking"
              element={<CRMWhatsAppLeadTrackingMadurai />}
            />
            <Route
              path="/best-crm-madurai-tamil-support-2025"
              element={<CRMTamilSpeakingMadurai />}
            />
            <Route
              path="/best-crm-madurai-multi-industry-comparison"
              element={<CRMAcrossIndustriesMadurai />}
            />

            <Route
              path="/best-crm-madurai-sales-team-2025"
              element={<BestCRMMaduraiSalesTeams2025 />}
            />
            <Route
              path="/best-crm-madurai-automated-followups"
              element={<BestCRMMaduraiAutomatedFollowups />}
            />
            <Route
              path="/best-crm-madurai-lead-generation"
              element={<BestCRMMaduraiLeadGenerationConversion />}
            />

            <Route
              path="/best-crm-madurai-field-sales"
              element={<FieldSalesCRM />}
            />
            <Route
              path="/best-crm-madurai-quotation-management"
              element={<QuotationInvoiceCRM />}
            />
            <Route
              path="/best-crm-madurai-b2c-businesses"
              element={<BestCRMMaduraiB2C />}
            />
            <Route
              path="/best-crm-madurai-pipeline-visibility"
              element={<BestCRMMaduraiSalesPipeline />}
            />
            <Route
              path="/best-crm-madurai-reporting-analytics"
              element={<BestCRMMaduraiReporting />}
            />

            <Route
              path="/best-crm-madurai-easy-to-use"
              element={<EasyToUseCRMMadurai />}
            />
            <Route
              path="/best-crm-madurai-customer-retention"
              element={<BestCRMMaduraiRetention />}
            />
            <Route
              path="/best-crm-madurai-multi-branch-businesses"
              element={<BestCRMMaduraiMultiBranch />}
            />
            <Route
              path="/best-crm-madurai-after-sales-service"
              element={<BestCRMMaduraiAfterSales />}
            />
            <Route
              path="/best-crm-madurai-festive-season-sales"
              element={<BestCRMMaduraiFestiveSales />}
            />
            <Route
              path="/best-crm-madurai-referral-management"
              element={<BestCRMMaduraiReferral />}
            />

            <Route
              path="/best-crm-madurai-telecalling-teams"
              element={<BestCRMMaduraiTelecalling />}
            />
            <Route
              path="/best-crm-madurai-excel-migration"
              element={<ExcelToCRMMadurai />}
            />
            <Route
              path="/best-crm-madurai-customer-feedback"
              element={<BestCRMMaduraiCustomerFeedback />}
            />
            <Route
              path="/best-crm-madurai-solopreneurs-freelancers"
              element={<BestCRMMaduraiSolopreneurs />}
            />
            <Route
              path="/best-crm-madurai-digital-marketing-agencies"
              element={<BestCRMMaduraiDigitalMarketing />}
            />
            <Route
              path="/best-crm-madurai-team-target-tracking"
              element={<BestCRMMaduraiTeamPerformance />}
            />
            <Route
              path="/best-crm-madurai-construction-companies"
              element={<BestCRMMaduraiConstruction />}
            />
            <Route
              path="/best-crm-madurai-event-management-businesses"
              element={<EventManagementCRM />}
            />
            <Route
              path="/best-crm-madurai-logistics-transport"
              element={<LogisticsTransportCRM />}
            />

            <Route
              path="/best-crm-madurai-new-business-launch"
              element={<BestCRMMaduraiLaunchBusiness />}
            />
            <Route
              path="/best-crm-madurai-instagram-facebook-leads"
              element={<BestCRMMaduraiSocialLeads />}
            />
            <Route
              path="/best-crm-madurai-renewal-subscription-tracking"
              element={<BestCRMMaduraiRenewalSubscriptionTracking />}
            />
            <Route
              path="/best-crm-madurai-hotel-hospitality"
              element={<BestCRMMaduraiHotelsHospitality />}
            />
            <Route
              path="/best-crm-madurai-customer-complaint-management"
              element={<BestCRMMaduraiComplaintEscalation />}
            />
            <Route
              path="/best-crm-madurai-sales-manager-visibility"
              element={<BestCRMMaduraiSalesManagerVisibility />}
            />
            <Route
              path="/best-crm-madurai-repeat-customer-growth"
              element={<BestCRMMaduraiRepeatCustomers />}
            />
            <Route
              path="/best-crm-madurai-home-services"
              element={<BestCRMMaduraiHomeServicesRepair />}
            />
            <Route
              path="/crm-madurai-temples-pilgrimage-tourism"
              element={<BestCRMMaduraiTourism />}
            />
            <Route
              path="/best-crm-madurai-women-entrepreneurs"
              element={<WomenEntrepreneursCRM />}
            />
            <Route
              path="/crm-madurai-vernacular-voice-calls"
              element={<VoiceCallTamilCRM />}
            />
            <Route
              path="/best-crm-madurai-auto-dealerships"
              element={<AutoDealershipCRM />}
            />
            <Route
              path="/crm-madurai-peak-season-demand"
              element={<PeakSeasonCRM />}
            />
            <Route
              path="/best-crm-madurai-accountants-ca-firms"
              element={<CAFirmsCRM />}
            />
            <Route
              path="/crm-madurai-sales-rep-daily-workflow"
              element={<MaduraiSalesRepCRM />}
            />
            <Route
              path="/best-crm-madurai-regional-language-reports"
              element={<TamilEnglishReportsCRM />}
            />
            <Route
              path="/crm-madurai-growth-from-tier2-city"
              element={<MaduraiBusinessesNationalCRM />}
            />
            <Route
              path="/best-crm-madurai-printing-packaging-industry"
              element={<PrintingPackagingCRM />}
            />
            <Route
              path="/best-crm-madurai-pharma-medical-reps"
              element={<PharmaMedicalCRM />}
            />
            <Route
              path="/best-crm-madurai-under-500-per-month"
              element={<BestCRMMaduraiAffordable />}
            />
            <Route
              path="/best-crm-madurai-multilocation-franchise"
              element={<BestCRMMaduraiMultiLocation />}
            />

            <Route
              path="/best-crm-madurai-interior-designers-architects"
              element={<InteriorDesignArchitectCRM />}
            />
            <Route
              path="/best-crm-madurai-offline-online-sync"
              element={<OfflineOnlineSyncCRM />}
            />
            <Route
              path="/best-crm-madurai-customer-birthday-anniversary-alerts"
              element={<BirthdayAnniversaryCRM />}
            />

            <Route
              path="/best-crm-madurai-it-software-companies"
              element={<ITSoftwareCRM />}
            />
            <Route
              path="/best-crm-madurai-gst-invoice-integration"
              element={<GSTInvoiceCRM />}
            />
            <Route
              path="/best-crm-madurai-student-enrollment-coaching"
              element={<StudentEnrollmentCRM />}
            />
            <Route
              path="/best-crm-madurai-jewellery-gold-shops"
              element={<JewelleryGoldShopCRM />}
            />
            <Route
              path="/best-crm-madurai-restaurant-food-business"
              element={<RestaurantCateringCRM />}
            />
            <Route
              path="/best-crm-madurai-solar-energy-companies"
              element={<SolarEnergyCRM />}
            />

            <Route
              path="/best-crm-madurai-property-builders-developers"
              element={<PropertyBuildersCRM />}
            />
            <Route
              path="/best-crm-madurai-gym-fitness-centres"
              element={<GymFitnessCRM />}
            />
            <Route
              path="/best-crm-madurai-import-export-businesses"
              element={<ImportExportCRM />}
            />
            <Route
              path="/best-crm-madurai-insurance-agents"
              element={<InsuranceCRM />}
            />
            <Route
              path="/best-crm-madurai-reduce-sales-cycle"
              element={<SalesCycleCRM />}
            />
            <Route
              path="/best-crm-madurai-customer-win-back-campaigns"
              element={<WinBackCRM />}
            />
            <Route
              path="/best-crm-madurai-sales-target-achievement"
              element={<SalesTargetsCRM />}
            />
            <Route
              path="/best-crm-madurai-travel-tour-operators"
              element={<TravelAgentCRM />}
            />
            <Route
              path="/best-crm-madurai-beauty-salon-spa"
              element={<BestCRMBeautySalonsSpasMadurai />}
            />

            <Route
              path="/best-crm-madurai-agriculture-agribusiness"
              element={<AgricultureAgribusinessCRM />}
            />
            <Route
              path="/best-crm-madurai-legal-law-firms"
              element={<LegalCRM />}
            />
            <Route
              path="/best-crm-madurai-reduce-missed-followups"
              element={<MissedFollowUpsCRM />}
            />

            <Route
              path="/best-crm-madurai-school-management"
              element={<SchoolEducationCRM />}
            />
            <Route
              path="/best-crm-madurai-franchise-onboarding"
              element={<BestCRMFranchisePartnersMadurai />}
            />
            <Route
              path="/best-crm-madurai-daily-revenue-tracking"
              element={<BestCRMMaduraiRevenueDealTracking />}
            />

            <Route
              path="/best-crm-madurai-two-wheeler-dealers"
              element={<TwoWheelerCRM />}
            />
            <Route
              path="/best-crm-madurai-vendor-supplier-management"
              element={<VendorSupplierCRM />}
            />
            <Route
              path="/best-crm-madurai-customer-experience"
              element={<BestCRMMadurai />}
            />

            <Route
              path="/best-crm-madurai-business-digital-transformation"
              element={<DigitalTransformationCRM />}
            />
            <Route
              path="/best-crm-madurai-missed-lead-recovery"
              element={<BestCRMMaduraiRecoverLeads />}
            />
            <Route
              path="/best-crm-madurai-business-owners-guide"
              element={<CompleteCRMGuideMadurai />}
            />

            <Route
              path="/best-crm-madurai-real-time-notifications"
              element={<RealTimeAlertsCRM />}
            />
            <Route
              path="/best-crm-madurai-customer-history-tracking"
              element={<BestCRMMaduraiCustomerHistory />}
            />
            <Route
              path="/best-crm-madurai-sales-visibility-dashboard"
              element={<SalesVisibilityTeamTransparencyCRM />}
            />

            <Route
              path="/best-crm-madurai-low-investment-high-return"
              element={<LowInvestmentHighROICRM />}
            />
            <Route
              path="/best-crm-madurai-business-process-automation"
              element={<AutomateDailyProcessesCRM />}
            />
            <Route
              path="/best-crm-madurai-competitive-advantage"
              element={<BestCRMMaduraiCompetitiveAdvantage />}
            />
            <Route
              path="/byposs-vs-traditional-crm-madurai"
              element={<BypossVsTraditionalCRM />}
            />
            <Route
              path="/best-crm-madurai-byposs-all-in-one-platform"
              element={<BypassAllInOneCRM />}
            />
            <Route
              path="/why-madurai-businesses-choose-byposs-over-crm"
              element={<BypossvsCRM />}
            />

            <Route
              path="/byposs-crm-erp-hrms-madurai-business-growth"
              element={<BypossCRMERPHRMS />}
            />
            <Route
              path="/madurai-startups-switch-to-byposs-platform"
              element={<MaduraiStartupsBypassBusinessOS />}
            />
            <Route
              path="/byposs-crm-lead-automation-madurai"
              element={<BypossLeadAutomationMadurai />}
            />
            <Route
              path="/best-business-os-madurai-byposs-vs-erp"
              element={<BypossBusinessOSvsTradtionalERP />}
            />
            <Route
              path="/byposs-digital-transformation-madurai-businesses"
              element={<BypassDigitalTransformationMadurai />}
            />
            <Route
              path="/byposs-crm-automation-small-business-madurai"
              element={<BypossCRMSmallBusiness />}
            />

            <Route
              path="/future-of-crm-in-madurai-byposs-business-os"
              element={<FutureOfCRMByposs />}
            />
            <Route
              path="/byposs-unified-data-single-source-of-truth"
              element={<BypassTransformationMadurai />}
            />
            <Route
              path="/byposs-role-based-access-control-business-security"
              element={<BypassRoleBasedAccessControl />}
            />

            <Route
              path="/byposs-multi-location-business-management"
              element={<ManageMultiBranchBypassCRM />}
            />
            <Route
              path="/byposs-workflow-automation-engine-explained"
              element={<BypassWorkflowAutomationEngine />}
            />
            <Route
              path="/byposs-business-intelligence-dashboard-guide"
              element={<BusinessIntelligenceDashboardsByposs />}
            />

            <Route
              path="/byposs-api-integrations-connect-your-business-tools"
              element={<BypossCRMIntegration />}
            />
            <Route
              path="/byposs-cloud-saas-benefits-for-indian-businesses"
              element={<CloudSaaSFutureIndianBusinesses />}
            />
            <Route
              path="/byposs-employee-productivity-tracking-hrms"
              element={<BoostEmployeeProductivityBypossHRMS />}
            />

            <Route
              path="/byposs-finance-cashflow-profit-tracking"
              element={<TrackCashFlowProfitBypassFinance />}
            />
            <Route
              path="/byposs-inventory-warehouse-automation-guide"
              element={<WarehouseInventoryAutomationByposs />}
            />
            <Route
              path="/best-crm-madurai-ai-driven-decision-making"
              element={<BestCRMMaduraiAIDrivenBusinessDecisions />}
            />
            <Route
              path="/byposs-vs-multiple-software-tools-madurai"
              element={<BypossVsMultipleSoftware />}
            />
            <Route
              path="/best-crm-madurai-business-automation-scale"
              element={<BestCRMMaduraiAutomate />}
            />
            <Route
              path="/byposs-complete-business-ecosystem-madurai"
              element={<BypassCompleteBusinessEcosystemMadurai />}
            />
            <Route
              path="/spreadsheet-isnt-crm-automation-small-business"
              element={<SpreadsheetVsCRM />}
            />
            <Route
              path="/2026-small-business-tech-stack-scaling-growth"
              element={<SmallBusinessTechStack />}
            />
            <Route
              path="/modern-hrms-boost-productivity-small-business"
              element={<BeyondPayrollHRMS />}
            />
            <Route
              path="/crm-sales-automation-startups"
              element={<SalesAutomationStartups />}
            />
            <Route
              path="/integrated-business-management-profitability"
              element={<IntegratedBusinessManagement />}
            />
            <Route
              path="/master-remote-support-zoho-unattended-access-login"
              element={<ZohoUnattendedAccessLogin />}
            />
            <Route
              path="/zoho-teamviewer-vs-integrated-crm-small-business-support"
              element={<ZohoTeamViewerVsCRM />}
            />
            <Route
              path="/troubleshooting-faster-zoho-login-assist-workflow"
              element={<ZohoLoginAssistWorkflow />}
            />
            <Route
              path="/modern-business-growth-stack-crm-2026"
              element={<ModernBusinessGrowthStack />}
            />
            <Route
              path="/maximizing-roi-with-crm-tools-guide"
              element={<MaximizingROIWithCRMTools />}
            />
            <Route
              path="/blueprint-scalable-growth-best-crm-software"
              element={<BlueprintScalableGrowthCRM />}
            />
            <Route
              path="/from-leads-to-loyalty-customer-relationship-software"
              element={<LeadsToLoyaltyCRM />}
            />
            <Route
              path="/madurai-real-estate-service-businesses-crm"
              element={<MaduraiCRMSwitchGuide />}
            />
            <Route
              path="/best-billing-software-madurai-retail-shops"
              element={<BestBillingSoftwareMadurai />}
            />
            <Route
              path="/modernize-madurai-departmental-store-ai-inventory-management"
              element={<AIInventoryManagementMadurai />}
            />
            <Route
              path="/cloud-based-kitchen-management-madurai-restaurants"
              element={<MaduraiRestaurantCloudKitchen />}
            />
            <Route
              path="/mobile-first-erp-madurai-wholesalers"
              element={<MaduraiWholesalersERP />}
            />
            <Route
              path="/customizable-crm-anna-nagar-boutiques"
              element={<AnnaNagarBoutiqueCRM />}
            />
            <Route
              path="/2026-retail-trends-madurai-shop-owners"
              element={<RetailTrends2026Madurai />}
            />

            <Route
              path="/opening-branded-footwear-shop-madurai-checklist"
              element={<FootwearShopChecklist />}
            />
            <Route
              path="/best-integrated-pos-qr-billing-tamil-nadu"
              element={<SeamlessPaymentsPOS />}
            />
            <Route
              path="/fast-track-billing-solutions-madurai-supermarkets"
              element={<SupermarketFastBilling />}
            />
            <Route
              path="/gst-billing-features-madurai-startups"
              element={<GSTBillingMaduraiStartups />}
            />
            <Route
              path="/fix-leaky-sales-funnel-byposs-crm"
              element={<LeakySalesFunnelCRM />}
            />
            <Route
              path="/whatsapp-crm-integrations-local-business-growth"
              element={<WhatsAppCRMIntegration />}
            />
            <Route
              path="/field-service-operations-cloud-crm-solutions"
              element={<FieldServiceCRMOperations />}
            />
            <Route
              path="/multi-tenant-crm-startups-cost-savings"
              element={<MultiTenantCRMStartups />}
            />
            <Route
              path="/all-in-one-crm-hrms-vs-fragmented-apps"
              element={<AllInOneCRMHRMS />}
            />
            <Route
              path="/5-star-support-unified-service-crm"
              element={<FiveStarServiceCRM />}
            />
            <Route
              path="/zero-touch-lead-management-sales-speed"
              element={<ZeroTouchLeadManagement />}
            />
            <Route
              path="/flexible-crm-platforms-niche-businesses"
              element={<FlexibleCRMNicheBusiness />}
            />
            <Route
              path="/real-time-analytics-quarterly-revenue-forecasting"
              element={<RealTimeRevenueForecasting />}
            />
            <Route
              path="/geotargeted-email-sms-campaigns-crm"
              element={<GeotargetedCampaignsCRM />}
            />
            <Route
              path="/byposs-all-in-one-business-management-retail-chains"
              element={<BypassRetailChainEngine />}
            />
            <Route
              path="/byposs-hrms-employee-management-madurai-startups"
              element={<BypossMaduraiHRMS />}
            />
            <Route
              path="/byposs-pos-gst-billing-inventory-supermarkets"
              element={<BypossSupermarketPOS />}
            />
            <Route
              path="/byposs-cloud-kitchen-restaurant-pos-madurai"
              element={<BypossFoodOutletPOS />}
            />
            <Route
              path="/byposs-fleet-logistics-consignment-tracking-crm"
              element={<FleetLogisticsCRM />}
            />
            <Route
              path="/byposs-agro-processing-cold-chain-inventory-crm"
              element={<AgroProcessingCRM />}
            />
            <Route
              path="/smart-dashboards-dairy-farms-milk-processing"
              element={<DairyFarmManagement />}
            />
            <Route
              path="/byposs-mrp-production-tracking-light-engineering"
              element={<MRPProductionTracking />}
            />
            <Route
              path="/byposs-inventory-engine-steel-metal-scrap-yards"
              element={<BypassSteelScrapYardInventory />}
            />
            <Route
              path="/integrated-hrms-drives-employee-productivity"
              element={<HRMSProductivity />}
            />
            <Route
              path="/billing-software-madurai-jewelry-vessel-shops"
              element={<JewelryVesselBilling />}
            />
            <Route
              path="/smart-billing-sellur-timber-yards"
              element={<TimberYardBilling />}
            />
            <Route
              path="/enterprise-switching-unified-b2b-operations-platforms"
              element={<EnterpriseB2BPlatform />}
            />
            <Route
              path="/b2b-crm-strategies-industrial-manufacturing-hubs"
              element={<B2BManufacturingCRM />}
            />
            <Route
              path="/eliminating-asset-misplacement-cloud-operations-crm"
              element={<AssetMisplacementCRM />}
            />
            <Route
              path="/automating-high-value-vendor-invoicing-enterprises"
              element={<VendorInvoicingAutomation />}
            />
            <Route
              path="/legacy-billing-to-high-velocity-cloud-pos"
              element={<HighVelocityCloudPOS />}
            />
            <Route
              path="/consolidated-business-software-financial-benefits"
              element={<ConsolidatedBusinessSoftware />}
            />
            <Route
              path="/no-code-business-automation-first-workflow"
              element={<NoCodeBusinessAutomation />}
            />
            <Route
              path="/byposs-hrms-pump-engineering-workshops"
              element={<IndustrialHRMS />}
            />
            <Route
              path="/chennai-tech-agencies-cut-subscription-overhead-byposs"
              element={<ChennaiTechAgencies />}
            />
            <Route
              path="/centralizing-logistics-wholesale-trade-crm-dashboard"
              element={<LogisticsCRM />}
            />
            <Route
              path="/salem-wholesalers-sync-sales-staff-byposs"
              element={<SalemWholesalersBlog />}
            />
            <Route
              path="/streamlining-textile-hubs-integrated-crm-hrms"
              element={<TextileHubBlog />}
            />
            <Route
              path="/byposs-crm-billing-data-automated-marketing"
              element={<BypossMarketingBlog />}
            />
            <Route
              path="/instant-invoices-mobile-sync-office-crm"
              element={<MobileBillingCRM />}
            />
            <Route
              path="/separate-crm-billing-apps-hidden-costs"
              element={<SeparateCRMBillingCost />}
            />
            <Route
              path="/tracking-customer-site-visits-custom-orders-payments"
              element={<CustomOrderMilestoneTracking />}
            />
            <Route
              path="/eliminating-double-data-entry-errors-small-business"
              element={<EliminatingDoubleDataEntry />}
            />
            <Route
              path="/streamlining-bulk-quotations-distributor-billing"
              element={<BulkQuotationsDistributorBilling />}
            />
            <Route
              path="/customer-profiles-credit-billing-limits"
              element={<CustomerProfilesCreditBillingLimits />}
            />
            <Route
              path="/first-inbound-lead-to-final-gst-bill-byposs"
              element={<LeadToGSTBillingWorkflowBlog />}
            />
            <Route
              path="/crm-estimates-to-gst-bills-one-click"
              element={<EstimateToGSTInvoiceBlog />}
            />
            <Route
              path="/subscription-businesses-automated-billing-reminders"
              element={<SubscriptionBillingAutomation />}
            />
            <Route
              path="/pos-checkout-automated-supplier-purchases"
              element={<POSCheckoutSupplierAutomation />}
            />
            <Route
              path="/bulk-pricing-client-contracts-dashboard"
              element={<BulkPricingClientContracts />}
            />
            <Route
              path="/crm-credit-caps-auto-lock-pos-invoicing"
              element={<CRMCreditCapsPOSLock />}
            />
            <Route
              path="/on-site-client-payments-office-crm-sync"
              element={<OnSiteClientPaymentsCRM />}
            />
            <Route
              path="/cloud-based-corporate-asset-logging"
              element={<PreventingAssetMisplacement />}
            />
            <Route
              path="/role-based-data-permissions-client-portfolios"
              element={<SecuringClientPortfoliosRBAC />}
            />
            <Route
              path="/construction-material-estimation-tender-management"
              element={<ConstructionCRM />}
            />
            <Route
              path="/client-retainers-project-hours-inbound-leads"
              element={<AgencyProjectTrackingCRM />}
            />
            <Route
              path="/sync-leads-attendance-project-bills"
              element={<SyncLeadsAttendanceProjectBills />}
            />
            <Route
              path="/client-timelines-task-delegation-framework"
              element={<ClientTimelineTaskDelegationBlog />}
            />
            <Route
              path="/crm-health-checks-b2b-client-portfolios"
              element={<CRMHealthChecksB2BPortfoliosBlog />}
            />
            <Route
              path="/prevent-sales-reps-exporting-client-lists"
              element={<PreventingSalesRepDataExportBlog />}
            />
            <Route
              path="/reusable-project-task-checklists-client-onboarding"
              element={<DelegatingProjectTasksExternalWorkersBlog />}
            />
            <Route
              path="/activity-based-dashboards-delayed-employee-tasks"
              element={<ActivityBasedDashboardsBlog />}
            />
            <Route
              path="/delegate-project-tasks-external-workers-securely"
              element={<ReusableProjectTaskChecklistsBlog />}
            />
            <Route
              path="/preventing-employee-burnout-high-ticket-projects"
              element={<PreventingEmployeeBurnout />}
            />
            <Route
              path="/premium-client-live-checklist-progress-updates"
              element={<ClientLiveChecklistUpdates />}
            />
            <Route
              path="/task-assignment-chat-apps-costly-project-mistakes"
              element={<WhyChatAppsFailClientProjects />}
            />
            <Route
              path="/live-teammate-task-sheets-status-meetings"
              element={<LiveTeammateTaskSheets />}
            />
            <Route
              path="/multi-teammate-task-templates-recurring-projects"
              element={<MultiTeammateTaskTemplates />}
            />
            <Route
              path="/subtasks-internal-approvals-high-ticket-projects"
              element={<SubTasksInternalApprovals />}
            />

            <Route
              path="/employee-task-history-logs-regulatory-compliance"
              element={<EmployeeTaskHistoryComplianceCRM />}
            />
            <Route
              path="/reassign-client-tasks-medical-leave"
              element={<ReassigningTasksMedicalLeaveCRM />}
            />
            <Route
              path="/automated-alerts-overdue-employee-tasks"
              element={<OverdueTaskAlertsOperationsCRM />}
            />
            <Route
              path="/client-approvals-teammate-task-checklists"
              element={<ClientApprovalTaskChecklist />}
            />
            <Route
              path="/project-profitability-worker-hours-client-invoices"
              element={<ProjectProfitabilityWorkerHours />}
            />
            <Route
              path="/breaking-client-milestones-into-teammate-actions"
              element={<MilestoneTaskDelegation />}
            />
            <Route
              path="/verify-remote-task-completion-mobile-media"
              element={<VerifyingRemoteTaskCompletion />}
            />
            <Route
              path="/attendance-logs-project-task-boards-service-margins"
              element={<DisconnectedAttendanceLogsMargins />}
            />
            <Route
              path="/live-attendance-metrics-task-delay-alerts"
              element={<LiveAttendanceMetricsTaskAlerts />}
            />
            <Route
              path="/merged-attendance-task-streams-morning-operations"
              element={<MergedAttendanceTaskStreams />}
            />
            <Route
              path="/employee-shift-overruns-unbilled-client-changes"
              element={<ShiftOverrunsUnbilledTasks />}
            />
            <Route
              path="/contractor-task-attendance-rules-secure-access"
              element={<ContractorTaskAccessCRM />}
            />
            <Route
              path="/disconnected-hrms-fragmented-crm-service-agency-growth"
              element={<DisconnectedHRMSFragmentedCRM />}
            />
            <Route
              path="/audit-underallocated-labor-hours-retainer-contracts"
              element={<AuditingUnderAllocatedLaborHours />}
            />
            <Route
              path="/prevent-task-updates-outside-client-workplace"
              element={<PreventingTaskUpdatesOutsideWorkplace />}
            />

            <Route
              path="/instant-task-rerouting-critical-team-member-sick"
              element={<InstantTaskRerouting />}
            />
            <Route
              path="/project-scope-creep-late-clockout-analysis"
              element={<IsolatingScopeCreep />}
            />
            <Route
              path="/private-task-attendance-subcontractors"
              element={<SubcontractorTaskAssignment />}
            />
          </Route>

          {/* 🟢 STATIC (PUBLIC) */}
          {/* <Route element={<StaticLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/industrycreate" element={<IndustryCreate />} />
             <Route path="/upgrade" element={<Upgrade />} /> */}
          {/* <Route path="/app/login" element={<Login />} />
           <Route path="/app/createindustry" element={<CreateIndustry />} /> */}
          {/* <Route path="/about" element={<About />} />
           <Route path="/features" element={<Features />} />
           <Route path="/productinformation" element={<ProductInformation />} />
           <Route path="/contact" element={<Contact />} /> */}
          {/* <Route path="/blogs" element={<BlogList />} />
           <Route path="/blogs/:slug" element={<BlogDetails />} />
           <Route path="/whychooseus" element={<WhyChooseUs />} /> */}
          {/* <Route path="/crm-lead-management" element={<LeadManagementCRM />} />
           <Route path="/best-crm-madurai" element={<BestCRMSoftwareMadurai />} />
           <Route path="/crm-sales-automation" element={<CRMSalesAutomationGuide />} />
           <Route path="/crm-customer-retention" element={<CustomerRetentionCRM />} />
           <Route path="/crm-pipeline-management" element={<SalesPipelineCRM />} />
           <Route path="/crm-data-analytics" element={<CRMDataAnalytics />} />
           <Route path="/crm-email-marketing" element={<EmailMarketingIntegrationCRM />} />
           <Route path="/mobile-crm-benefits" element={<MobileCRMEssential2025 />} />
           <Route path="/crm-integration-tools" element={<TopCRMIntegrationTools />} />
           <Route path="/crm-for-small-business" element={<CRMSmallBusinesses />} />
           <Route path="/crm-customer-service" element={<EnhanceCustomerServiceCRM />} />
           <Route path="/crm-forecasting" element={<SalesForecastingCRM />} />
           <Route path="/crm-team-collaboration" element={<BoostTeamCollaborationCRM />} />
           <Route path="/crm-roi-guide" element={<CalculatingROIFromCRM />} />
           <Route path="/crm-automation-workflows" element={<CRMAutomationWorkflows />} />
           <Route path="/crm-customer-segmentation" element={<CustomerSegmentationStrategiesCRM />} />
           <Route path="/crm-vs-spreadsheets" element={<CRMvsSpreadsheets />} />
           <Route path="/crm-reporting-dashboards" element={<BuildPowerfulCRMReportingDashboards />} />
           <Route path="/crm-security-best-practices" element={<CRMSecurityProtectingCustomerData />} />
           <Route path="/crm-migration-guide" element={<CRMMigrationGuide />} />
           <Route path="/crm-ai-features" element={<AIPoweredCRMFeatures />} />
           <Route path="/crm-customization-tips" element={<CRMCustomization />} />
           <Route path="/crm-social-media-integration" element={<SocialMediaCRM />} />
           <Route path="/crm-training-adoption" element={<CRMTraining />} />
           <Route path="/crm-implementation-strategy" element={<CRMImplementationStrategy />} />
           <Route path="/crm-kpi-metrics" element={<CRMKPIsMetrics />} />
           <Route path="/crm-lead-scoring" element={<CRMLeadScoring />} />
           <Route path="/crm-sales-funnel-optimization" element={<OptimizeSalesFunnelCRM />} />
           <Route path="/crm-customer-lifecycle-management" element={<CustomerLifecycleCRM />} />
           <Route path="/crm-churn-reduction-strategies" element={<CRMStrategiesReduceChurn />} />
           <Route path="/crm-omnichannel-strategy" element={<OmnichannelCRMStrategy />} />
           <Route path="/crm-predictive-analytics" element={<PredictiveAnalyticsCRM />} />
           <Route path="/crm-chatbot-integration" element={<CRMChatbotIntegrationGuide />} />
           
           <Route path="/crm-generative-ai" element={<GenerativeAICRMFeatures />} />
           <Route path="/crm-for-real-estate" element={<RealEstateCRMFeatures />} />
           <Route path="/crm-for-education-institutes" element={<EducationCRMFeatures />} />
           <Route path="/crm-for-hospitals-clinics" element={<CRMForHospitalsClinics />} />
           <Route path="/crm-for-manufacturing" element={<CRMForManufacturingCompanies />} />
           <Route path="/crm-for-retail-business" element={<CRMForRetailBusinesses />} />
           <Route path="/crm-for-financial-services" element={<CRMForFinancialServices />} />
           <Route path="/crm-for-startups" element={<WhyStartupsNeedCRM />} />
           <Route path="/how-to-choose-crm" element={<HowToChooseRightCRM />} />
           <Route path="/crm-pricing-guide" element={<CRMPricingGuide />} />
           <Route path="/cloud-vs-onpremise-crm" element={<CloudCRMvsOnPremise />} />
           <Route path="/open-source-vs-paid-crm" element={<OpenSourceCRMvsPaidCRM />} />
           <Route path="/crm-madurai-business-growth" element={<CRMMaduraiGrowth />} />
           <Route path="/crm-case-study" element={<CRMCaseStudy />} />
           <Route path="/common-crm-mistakes" element={<CommonCRMMistakes />} />
           <Route path="/crm-implementation-cost" element={<CRMImplementationCost />} />
           <Route path="/best-crm-software-madurai-2025" element={<BestCRMMadurai2025 />} />
           <Route path="/crm-for-textile-business-madurai" element={<CRMTextileGarmentMadurai />} />
           <Route path="/crm-for-trading-companies-madurai" element={<CRMTradingCompaniesMadurai />} />
           <Route path="/top-crm-features-madurai-smes" element={<CRMFeaturesMaduraiSMEs />} />
           <Route path="/crm-whatsapp-integration-madurai" element={<WhatsAppCRMMadurai />} />
           <Route path="/affordable-crm-madurai-small-business" element={<AffordableCRMMadurai />} />
           <Route path="/crm-tamil-language-support-madurai" element={<TamilLanguageCRMMadurai />} />
           <Route path="/crm-for-jewellery-shops-madurai" element={<JewelleryShopCRMMadurai />} />
           <Route path="/crm-vendor-comparison-madurai" element={<TopCRMVendorsMadurai />} />
           <Route path="/crm-comparison-madurai-entrepreneurs-2025" element={<CRMSoftwareComparison />} />
           <Route path="/madurai-startups-closing-deals-crm" element={<MaduraiStartupsCRMDeals />} />
           <Route path="/why-madurai-businesses-switching-to-crm" element={<WhyMaduraiBusinessesSwitchingToCRM />} />
           <Route path="/crm-education-coaching-madurai" element={<CRMMaduraiEducationBlog />} />
           <Route path="/crm-modernizing-madurai-business" element={<CRMMaduraiTempleToTech />} />
           <Route path="/madurai-retailers-crm-over-spreadsheets" element={<CRMMaduraiRetailersVsSpreadsheets />} />
           <Route path="/crm-healthcare-clinics-madurai-2025" element={<CRMMaduraiHealthcareClinicBuyersGuide />} />
           <Route path="/crm-roi-madurai-business-owner" element={<CRMMaduraiROIGuide />} />
           <Route path="/crm-features-b2b-wholesale-madurai" element={<CRMMaduraiB2BWholesaleDistributors />} />
           

           <Route path="/crm-onboarding-support-madurai" element={<CRMOnboardingSupportMadurai />} />
           <Route path="/crm-real-estate-agents-madurai-2025" element={<CRMRealEstateMadurai />} />
           <Route path="/best-crm-madurai-2025-ultimate-guide" element={<BestCRMMaduraiUltimateGuide />} />
           <Route path="/best-crm-madurai-manufacturing-distributors" element={<CRMForManufacturingDistributorsMadurai />} />
           <Route path="/best-crm-madurai-free-trial" element={<BestCRMFreeTrialMadurai />} />
           <Route path="/best-crm-madurai-customer-support" element={<CRMLocalSupportMadurai />} />
           <Route path="/best-crm-madurai-mobile-first" element={<CRMMobileFirstMadurai />} />
           <Route path="/best-crm-madurai-cloud-based" element={<CRMCloudBasedMadurai />} />
           <Route path="/best-crm-madurai-service-businesses" element={<CRMServiceBasedMadurai />} />
           <Route path="/best-crm-madurai-whatsapp-lead-tracking" element={<CRMWhatsAppLeadTrackingMadurai />} />
           <Route path="/best-crm-madurai-tamil-support-2025" element={<CRMTamilSpeakingMadurai />} />
           <Route path="/best-crm-madurai-multi-industry-comparison" element={<CRMAcrossIndustriesMadurai />} />

           <Route path="/best-crm-madurai-sales-team-2025" element={<BestCRMMaduraiSalesTeams2025 />} />
           <Route path="/best-crm-madurai-automated-followups" element={<BestCRMMaduraiAutomatedFollowups />} />
           <Route path="/best-crm-madurai-lead-generation" element={<BestCRMMaduraiLeadGenerationConversion />} />

           <Route path="/best-crm-madurai-field-sales" element={<FieldSalesCRM />} />
           <Route path="/best-crm-madurai-quotation-management" element={<QuotationInvoiceCRM />} />
           <Route path="/best-crm-madurai-b2c-businesses" element={<BestCRMMaduraiB2C />} />
           <Route path="/best-crm-madurai-pipeline-visibility" element={<BestCRMMaduraiSalesPipeline />} />
           <Route path="/best-crm-madurai-reporting-analytics" element={<BestCRMMaduraiReporting />} />

           <Route path="/best-crm-madurai-easy-to-use" element={<EasyToUseCRMMadurai />} />
           <Route path="/best-crm-madurai-customer-retention" element={<BestCRMMaduraiRetention />} />
           <Route path="/best-crm-madurai-multi-branch-businesses" element={<BestCRMMaduraiMultiBranch />} />
           <Route path="/best-crm-madurai-after-sales-service" element={<BestCRMMaduraiAfterSales />} />
           <Route path="/best-crm-madurai-festive-season-sales" element={<BestCRMMaduraiFestiveSales />} />
           <Route path="/best-crm-madurai-referral-management" element={<BestCRMMaduraiReferral />} />


           <Route path="/best-crm-madurai-telecalling-teams" element={<BestCRMMaduraiTelecalling />} />
           <Route path="/best-crm-madurai-excel-migration" element={<ExcelToCRMMadurai />} />
           <Route path="/best-crm-madurai-customer-feedback" element={<BestCRMMaduraiCustomerFeedback />} />
           <Route path="/best-crm-madurai-solopreneurs-freelancers" element={<BestCRMMaduraiSolopreneurs />} />
           <Route path="/best-crm-madurai-digital-marketing-agencies" element={<BestCRMMaduraiDigitalMarketing />} />
           <Route path="/best-crm-madurai-team-target-tracking" element={<BestCRMMaduraiTeamPerformance />} />
           <Route path="/best-crm-madurai-construction-companies" element={<BestCRMMaduraiConstruction />} />
           <Route path="/best-crm-madurai-event-management-businesses" element={<EventManagementCRM />} />
           <Route path="/best-crm-madurai-logistics-transport" element={<LogisticsTransportCRM />} />

           


           <Route path="/best-crm-madurai-new-business-launch" element={<BestCRMMaduraiLaunchBusiness />} />
           <Route path="/best-crm-madurai-instagram-facebook-leads" element={<BestCRMMaduraiSocialLeads />} />
           <Route path="/best-crm-madurai-renewal-subscription-tracking" element={<BestCRMMaduraiRenewalSubscriptionTracking />} />
           <Route path="/best-crm-madurai-hotel-hospitality" element={<BestCRMMaduraiHotelsHospitality />} />
           <Route path="/best-crm-madurai-customer-complaint-management" element={<BestCRMMaduraiComplaintEscalation />} />
           <Route path="/best-crm-madurai-sales-manager-visibility" element={<BestCRMMaduraiSalesManagerVisibility />} />
           <Route path="/best-crm-madurai-repeat-customer-growth" element={<BestCRMMaduraiRepeatCustomers />} />
           <Route path="/best-crm-madurai-home-services" element={<BestCRMMaduraiHomeServicesRepair />} />
           <Route path="/crm-madurai-temples-pilgrimage-tourism" element={<BestCRMMaduraiTourism />} />
           <Route path="/best-crm-madurai-women-entrepreneurs" element={<WomenEntrepreneursCRM />} />
           <Route path="/crm-madurai-vernacular-voice-calls" element={<VoiceCallTamilCRM />} />
           <Route path="/best-crm-madurai-auto-dealerships" element={<AutoDealershipCRM />} />
           <Route path="/crm-madurai-peak-season-demand" element={<PeakSeasonCRM />} />
           <Route path="/best-crm-madurai-accountants-ca-firms" element={<CAFirmsCRM />} />
           <Route path="/crm-madurai-sales-rep-daily-workflow" element={<MaduraiSalesRepCRM />} />
           <Route path="/best-crm-madurai-regional-language-reports" element={<TamilEnglishReportsCRM />} />
           <Route path="/crm-madurai-growth-from-tier2-city" element={<MaduraiBusinessesNationalCRM />} />
           <Route path="/best-crm-madurai-printing-packaging-industry" element={<PrintingPackagingCRM />} />
           <Route path="/best-crm-madurai-pharma-medical-reps" element={<PharmaMedicalCRM />} />
           <Route path="/best-crm-madurai-under-500-per-month" element={<BestCRMMaduraiAffordable />} />
           <Route path="/best-crm-madurai-multilocation-franchise" element={<BestCRMMaduraiMultiLocation />} />

          
          <Route path="/best-crm-madurai-interior-designers-architects" element={<InteriorDesignArchitectCRM />} />
          <Route path="/best-crm-madurai-offline-online-sync" element={<OfflineOnlineSyncCRM />} />
          <Route path="/best-crm-madurai-customer-birthday-anniversary-alerts" element={<BirthdayAnniversaryCRM />} />


          <Route path="/best-crm-madurai-it-software-companies" element={<ITSoftwareCRM />} />
          <Route path="/best-crm-madurai-gst-invoice-integration" element={<GSTInvoiceCRM />} />
          <Route path="/best-crm-madurai-student-enrollment-coaching" element={<StudentEnrollmentCRM />} />
          <Route path="/best-crm-madurai-jewellery-gold-shops" element={<JewelleryGoldShopCRM />} />
          <Route path="/best-crm-madurai-restaurant-food-business" element={<RestaurantCateringCRM />} />
          <Route path="/best-crm-madurai-solar-energy-companies" element={<SolarEnergyCRM />} />


          <Route path="/best-crm-madurai-property-builders-developers" element={<PropertyBuildersCRM />} />
          <Route path="/best-crm-madurai-gym-fitness-centres" element={<GymFitnessCRM />} />
          <Route path="/best-crm-madurai-import-export-businesses" element={<ImportExportCRM />} />
          <Route path="/best-crm-madurai-insurance-agents" element={<InsuranceCRM />} />
          <Route path="/best-crm-madurai-reduce-sales-cycle" element={<SalesCycleCRM />} />
          <Route path="/best-crm-madurai-customer-win-back-campaigns" element={<WinBackCRM />} />
          <Route path="/best-crm-madurai-sales-target-achievement" element={<SalesTargetsCRM />} />
          <Route path="/best-crm-madurai-travel-tour-operators" element={<TravelAgentCRM />} />
          <Route path="/best-crm-madurai-beauty-salon-spa" element={<BestCRMBeautySalonsSpasMadurai />} />


          <Route path="/best-crm-madurai-agriculture-agribusiness" element={<AgricultureAgribusinessCRM />} />
          <Route path="/best-crm-madurai-legal-law-firms" element={<LegalCRM />} />
          <Route path="/best-crm-madurai-reduce-missed-followups" element={<MissedFollowUpsCRM />} />

          <Route path="/best-crm-madurai-school-management" element={<SchoolEducationCRM />} />
          <Route path="/best-crm-madurai-franchise-onboarding" element={<BestCRMFranchisePartnersMadurai />} />
          <Route path="/best-crm-madurai-daily-revenue-tracking" element={<BestCRMMaduraiRevenueDealTracking />} />
           
          <Route path="/best-crm-madurai-two-wheeler-dealers" element={<TwoWheelerCRM />} />
          <Route path="/best-crm-madurai-vendor-supplier-management" element={<VendorSupplierCRM />} />
          <Route path="/best-crm-madurai-customer-experience" element={<BestCRMMadurai />} />


          <Route path="/best-crm-madurai-business-digital-transformation" element={<DigitalTransformationCRM />} />
          <Route path="/best-crm-madurai-missed-lead-recovery" element={<BestCRMMaduraiRecoverLeads />} />
          <Route path="/best-crm-madurai-business-owners-guide" element={<CompleteCRMGuideMadurai />} />

          <Route path="/best-crm-madurai-real-time-notifications" element={<RealTimeAlertsCRM />} />
          <Route path="/best-crm-madurai-customer-history-tracking" element={<BestCRMMaduraiCustomerHistory />} />
          <Route path="/best-crm-madurai-sales-visibility-dashboard" element={<SalesVisibilityTeamTransparencyCRM />} />


          <Route path="/best-crm-madurai-low-investment-high-return" element={<LowInvestmentHighROICRM />} />
          <Route path="/best-crm-madurai-business-process-automation" element={<AutomateDailyProcessesCRM />} />
          <Route path="/best-crm-madurai-competitive-advantage" element={<BestCRMMaduraiCompetitiveAdvantage />} />
          <Route path="/byposs-vs-traditional-crm-madurai" element={<BypossVsTraditionalCRM />} />
          <Route path="/best-crm-madurai-byposs-all-in-one-platform" element={<BypassAllInOneCRM />} />
          <Route path="/why-madurai-businesses-choose-byposs-over-crm" element={<BypossvsCRM />} />


          <Route path="/byposs-crm-erp-hrms-madurai-business-growth" element={<BypossCRMERPHRMS />} />
          <Route path="/madurai-startups-switch-to-byposs-platform" element={<MaduraiStartupsBypassBusinessOS />} />
          <Route path="/byposs-crm-lead-automation-madurai" element={<BypossLeadAutomationMadurai />} />
          <Route path="/best-business-os-madurai-byposs-vs-erp" element={<BypossBusinessOSvsTradtionalERP />} />
          <Route path="/byposs-digital-transformation-madurai-businesses" element={<BypassDigitalTransformationMadurai />} />
          <Route path="/byposs-crm-automation-small-business-madurai" element={<BypossCRMSmallBusiness />} />

          <Route path="/future-of-crm-in-madurai-byposs-business-os" element={<FutureOfCRMByposs />} />
          <Route path="/byposs-unified-data-single-source-of-truth" element={<BypassTransformationMadurai />} />
          <Route path="/byposs-role-based-access-control-business-security" element={<BypassRoleBasedAccessControl />} />


          <Route path="/byposs-multi-location-business-management" element={<ManageMultiBranchBypassCRM />} />
          <Route path="/byposs-workflow-automation-engine-explained" element={<BypassWorkflowAutomationEngine />} />
          <Route path="/byposs-business-intelligence-dashboard-guide" element={<BusinessIntelligenceDashboardsByposs />} />

          <Route path="/byposs-api-integrations-connect-your-business-tools" element={<BypossCRMIntegration />} />
          <Route path="/byposs-cloud-saas-benefits-for-indian-businesses" element={<CloudSaaSFutureIndianBusinesses />} />
          <Route path="/byposs-employee-productivity-tracking-hrms" element={<BoostEmployeeProductivityBypossHRMS />} />

          <Route path="/byposs-finance-cashflow-profit-tracking" element={<TrackCashFlowProfitBypassFinance />} />
          <Route path="/byposs-inventory-warehouse-automation-guide" element={<WarehouseInventoryAutomationByposs />} />
          <Route path="/best-crm-madurai-ai-driven-decision-making" element={<BestCRMMaduraiAIDrivenBusinessDecisions />} />
          <Route path="/byposs-vs-multiple-software-tools-madurai" element={<BypossVsMultipleSoftware />} />
          <Route path="/best-crm-madurai-business-automation-scale" element={<BestCRMMaduraiAutomate />} />
          <Route path="/byposs-complete-business-ecosystem-madurai" element={<BypassCompleteBusinessEcosystemMadurai />} />
          <Route path="/spreadsheet-isnt-crm-automation-small-business" element={<SpreadsheetVsCRM />} />
          <Route path="/2026-small-business-tech-stack-scaling-growth" element={<SmallBusinessTechStack />} />
          <Route path="/modern-hrms-boost-productivity-small-business" element={<BeyondPayrollHRMS />} />
          <Route path="/crm-sales-automation-startups" element={<SalesAutomationStartups />} />
          <Route path="/integrated-business-management-profitability" element={<IntegratedBusinessManagement />} />
          <Route path="/master-remote-support-zoho-unattended-access-login" element={<ZohoUnattendedAccessLogin />} />
          <Route path="/zoho-teamviewer-vs-integrated-crm-small-business-support" element={<ZohoTeamViewerVsCRM />} />
          <Route path="/troubleshooting-faster-zoho-login-assist-workflow" element={<ZohoLoginAssistWorkflow />} />
          <Route path="/modern-business-growth-stack-crm-2026" element={<ModernBusinessGrowthStack />} />
          <Route path="/maximizing-roi-with-crm-tools-guide" element={<MaximizingROIWithCRMTools />} />
          <Route path="/blueprint-scalable-growth-best-crm-software" element={<BlueprintScalableGrowthCRM />} />
          <Route path="/from-leads-to-loyalty-customer-relationship-software" element={<LeadsToLoyaltyCRM />} />
          <Route path="/madurai-real-estate-service-businesses-crm" element={<MaduraiCRMSwitchGuide />} />
          <Route path="/best-billing-software-madurai-retail-shops" element={<BestBillingSoftwareMadurai />} />
          <Route path="/modernize-madurai-departmental-store-ai-inventory-management" element={<AIInventoryManagementMadurai />} />
          <Route path="/cloud-based-kitchen-management-madurai-restaurants" element={<MaduraiRestaurantCloudKitchen />} />
          <Route path="/mobile-first-erp-madurai-wholesalers" element={<MaduraiWholesalersERP />} />
          <Route path="/customizable-crm-anna-nagar-boutiques" element={<AnnaNagarBoutiqueCRM />} />
          <Route path="/2026-retail-trends-madurai-shop-owners" element={<RetailTrends2026Madurai />} />


          <Route path="/login" element={<StaticLogin />} />
          <Route path="/static/signup" element={<SignupPage />} />
           <Route path="/static/createindustry" element={<CreateIndustry />} />
        </Route> */}

          <Route path="/static/admindashboard" element={<AdminTab />} />
          <Route path="/static/billing" element={<AdminTab />} />
          <Route path="/static/industryprofile" element={<AdminTab />} />
          <Route path="admin/login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <AuthProtectedRoute>
                <AdminLayout />
              </AuthProtectedRoute>
            }
          >
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="adminProfile" element={<AdminProfilePage />} />
            <Route path="industry" element={<Industry />} />
            <Route
              path="industrySubscription"
              element={<IndustrySubscription />}
            />
            <Route path="subscriptionPlan" element={<SubscriptionPlan />} />
            <Route path="industryBilling" element={<IndustryBilling />} />
            <Route path="create-admin" element={<CreateAdmin />} />
          </Route>

          {/* <Route path="/pricing" element={<Pricing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignupPage />} />
           <Route path="/admin/createindustry" element={<CreateIndustry />} /> */}

          {/* ✅ Payroll Routes */}
          <Route path="service-unavailable" element={<ServiceUnavailable />} />

          {/* ❌ FALLBACK */}
          <Route path="*" element={<NotFoundPage />} />
          <Route path="/mobile-camera" element={<MobileCamera />} />

          <Route path="/mobilecam-detection" element={<MobileCamDetection />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
};

export default App;
