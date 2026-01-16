import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import DrawRequests from './pages/DrawRequests';
import Accounts from './pages/Accounts';
import Transactions from './pages/Transactions';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Projects": Projects,
    "DrawRequests": DrawRequests,
    "Accounts": Accounts,
    "Transactions": Transactions,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};