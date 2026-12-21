import { Navigate } from "react-router-dom";
import "../styles/sign_in.css";
import "../index.css"

function SignOut() {
    sessionStorage.setItem("signedIn", "false");
    sessionStorage.setItem("signedInAs", "");
    sessionStorage.setItem("signedInAsRole", "");

    return (<>
    <Navigate to="/signin" replace></Navigate>
    </>);
}

export default SignOut;