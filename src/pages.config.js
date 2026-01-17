import AccountDetail from './pages/AccountDetail';
import Accounts from './pages/Accounts';
import AdminRevenue from './pages/AdminRevenue';
import CreateAccount from './pages/CreateAccount';
import Dashboard from './pages/Dashboard';
import Documentation from './pages/Documentation';
import DrawRequests from './pages/DrawRequests';
import Exceptions from './pages/Exceptions';
import Messages from './pages/Messages';
import Onboarding from './pages/Onboarding';
import Testing from './pages/Testing';
import Transactions from './pages/Transactions';
import UserManagement from './pages/UserManagement';
import ComplianceTest from './pages/ComplianceTest';
import Integrations from './pages/Integrations';
import EncompassIntegration from './pages/EncompassIntegration';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AccountDetail": AccountDetail,
    "Accounts": Accounts,
    "AdminRevenue": AdminRevenue,
    "CreateAccount": CreateAccount,
    "Dashboard": Dashboard,
    "Documentation": Documentation,
    "DrawRequests": DrawRequests,
    "Exceptions": Exceptions,
    "Messages": Messages,
    "Onboarding": Onboarding,
    "Testing": Testing,
    "Transactions": Transactions,
    "UserManagement": UserManagement,
    "ComplianceTest": ComplianceTest,
    "Integrations": Integrations,
    "EncompassIntegration": EncompassIntegration,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};