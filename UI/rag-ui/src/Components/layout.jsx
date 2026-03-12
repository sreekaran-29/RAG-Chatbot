import React from 'react';
import SideNavBar from './Navbar/SideNavBar';
import './Navbar/SideNav.css';

const Layout = ({ children }) => {
    return (
        <div>
            <SideNavBar />
            <div className="content">
                {children}
            </div>
        </div>
    );
}

export default Layout;
