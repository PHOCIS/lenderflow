import AccountDetail from './pages/AccountDetail';
import Accounts from './pages/Accounts';
import AdminRevenue from './pages/AdminRevenue';
import ComplianceTest from './pages/ComplianceTest';
import CreateAccount from './pages/CreateAccount';
import Dashboard from './pages/Dashboard';
import Documentation from './pages/Documentation';
import DrawRequests from './pages/DrawRequests';
import EncompassIntegration from './pages/EncompassIntegration';
import Exceptions from './pages/Exceptions';
import Integrations from './pages/Integrations';
import Messages from './pages/Messages';
import Onboarding from './pages/Onboarding';
import Testing from './pages/Testing';
import Transactions from './pages/Transactions';
import UserManagement from './pages/UserManagement';
import CEOAdmin from './pages/CEOAdmin';
import DemoSetup from './pages/DemoSetup';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AccountDetail": AccountDetail,
    "Accounts": Accounts,
    "AdminRevenue": AdminRevenue,
    "ComplianceTest": ComplianceTest,
    "CreateAccount": CreateAccount,
    "Dashboard": Dashboard,
    "Documentation": Documentation,
    "DrawRequests": DrawRequests,
    "EncompassIntegration": EncompassIntegration,
    "Exceptions": Exceptions,
    "Integrations": Integrations,
    "Messages": Messages,
    "Onboarding": Onboarding,
    "Testing": Testing,
    "Transactions": Transactions,
    "UserManagement": UserManagement,
    "CEOAdmin": CEOAdmin,
    "DemoSetup": DemoSetup,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};