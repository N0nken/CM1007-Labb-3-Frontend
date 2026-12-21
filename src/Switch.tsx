import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute";

import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import SignOut from "./pages/SignOut";

import PatientsList from './pages/Patients/Index';
import PatientAbout from './pages/Patients/About';
import PatientChat from './pages/Patients/Chat';
import PatientImageList from './pages/Patients/Images/Index';
import PatientImage from './pages/Patients/Images/Image';

const Switch = () => {
    return (
        <Routes>

            {/* Public routes */}
            <Route path="/" element={<SignIn />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />

            <Route
                path="/unauthorized"
                element={<h1>Access denied</h1>}
            />

            {/* All authenticated users */}
            <Route element={<ProtectedRoute />}>

                <Route path="/signout" element={<SignOut />} />

            </Route>

            {/* Practitioners only */}
            <Route element={
                        <ProtectedRoute allowedRoles={["PRACTITIONER"]} />
                   }>

                <Route path="/patients" element={<PatientsList />} />

            </Route>

            {/* Patients and practitioners */}
            <Route element={
                        <ProtectedRoute
                           allowedRoles={["PATIENT", "PRACTITIONER"]}
                       />
                   }>
                <Route
                    path="/patients/:id"
                    element={<PatientAbout />}
                />

                <Route
                    path="/patients/:id/chat"
                    element={<PatientChat />}
                />

                <Route
                    path="/patients/:id/images"
                    element={<PatientImageList />}
                />

                
            </Route>

            {/* Development route */}
            <Route
                path="/patients/:id/images/:image_id"
                element={<PatientImage />}
            />

            {/* Fallback route */}
            <Route path="*" element={<h1>404 - Page not found</h1>} />

        </Routes>
    );
};

export default Switch;