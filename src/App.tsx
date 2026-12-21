import './App.css';
import Switch from './Switch.tsx';
import { AuthProvider } from './auth/AuthContext';

function App() {
    return (
        <AuthProvider>
            <div>
                <Switch />
            </div>
        </AuthProvider>
    );
}

export default App;