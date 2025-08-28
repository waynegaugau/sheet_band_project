import React from 'react';
import { Routes, Route } from 'react-router-dom';
import PrivateRoute from './utils/PrivateRoute';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import SheetViewerPage from './pages/SheetViewerPage';
import SheetListByCollectionPage from './pages/SheetListByCollectionPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CreateSetlistPage from './pages/CreateSetlistPage';
import SetlistsPage from './pages/SetlistsPage';
import SetlistDetailPage from './pages/SetlistDetailPage';
import SheetsPage from './pages/SheetsPage';

const App = () => {
    return (
        <>
            <Header />
            <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/sheets/:id" element={<SheetViewerPage />} />
                <Route path="/collection/:collectionId" element={<SheetListByCollectionPage />} />

                {/* Private Routes */}
                <Route element={<PrivateRoute />}>
                    <Route path="/sheets" element={<SheetsPage />} /> {/* Thêm dòng này */}

                    <Route path="/setlists" element={<SetlistsPage />} />
                    <Route path="/setlists/create" element={<CreateSetlistPage />} />
                    <Route path="/setlists/:id" element={<SetlistDetailPage />} />
                </Route>
            </Routes>
        </>

    );
};

export default App;