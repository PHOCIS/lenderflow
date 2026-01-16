import AccountDetail from './pages/AccountDetail';
import Accounts from './pages/Accounts';
import CreateAccount from './pages/CreateAccount';
import Dashboard from './pages/Dashboard';
import Documentation from './pages/Documentation';
import DrawRequests from './pages/DrawRequests';
import Exceptions from './pages/Exceptions';
import Testing from './pages/Testing';
import Transactions from './pages/Transactions';
import AdminRevenue from './pages/AdminRevenue';
import Messages from './pages/Messages';
import Onboarding from './pages/Onboarding';
import UserManagement from './pages/UserManagement';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AccountDetail": AccountDetail,
    "Accounts": Accounts,
    "CreateAccount": CreateAccount,
    "Dashboard": Dashboard,
    "Documentation": Documentation,
    "DrawRequests": DrawRequests,
    "Exceptions": Exceptions,
    "Testing": Testing,
    "Transactions": Transactions,
    "AdminRevenue": AdminRevenue,
    "Messages": Messages,
    "Onboarding": Onboarding,
    "UserManagement": UserManagement,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};