import Accounts from './pages/Accounts';
import Dashboard from './pages/Dashboard';
import DrawRequests from './pages/DrawRequests';
import Projects from './pages/Projects';
import Transactions from './pages/Transactions';
import Exceptions from './pages/Exceptions';
import Documentation from './pages/Documentation';
import Testing from './pages/Testing';
import CreateAccount from './pages/CreateAccount';
import AccountDetail from './pages/AccountDetail';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Accounts": Accounts,
    "Dashboard": Dashboard,
    "DrawRequests": DrawRequests,
    "Projects": Projects,
    "Transactions": Transactions,
    "Exceptions": Exceptions,
    "Documentation": Documentation,
    "Testing": Testing,
    "CreateAccount": CreateAccount,
    "AccountDetail": AccountDetail,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};