import React, { useState } from 'react';
import { ethers } from 'ethers';


// Replace with your contract ABI & deployed address
const CONTRACT_ADDRESS = '<PUT_YOUR_CONTRACT_ADDRESS_HERE>';
const CONTRACT_ABI = [
// minimal ABI items used in this example
"function register(string username, bytes32 passwordHash)",
"function setOTP(bytes32 otpHash)",
"function authenticate(bytes32 passwordHash, bytes32 otpHash)",
"event UserRegistered(address indexed user, string username)",
"event OTPUpdated(address indexed user, uint256 expiry)",
"event LoginSuccessful(address indexed user)",
"event LoginFailed(address indexed user, string reason)"
];


export default function App(){
const [username, setUsername] = useState('');
const [password, setPassword] = useState('');
const [otp, setOtp] = useState('');
const [qr, setQr] = useState(null);


async function connectWallet(){
if (!window.ethereum) return alert('Install MetaMask');
await window.ethereum.request({ method: 'eth_requestAccounts' });
const provider = new ethers.providers.Web3Provider(window.ethereum);
const signer = provider.getSigner();
return { provider, signer };
}


function hashText(text){
// SHA-256 hex via ethers
return ethers.utils.sha256(ethers.utils.toUtf8Bytes(text));
}
async function handleCreateSecret(){
// call backend to create secret + QR code
const res = await fetch('http://localhost:4000/create-secret', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ username })
});
const data = await res.json();
setQr(data.qrcode);
alert('Scan QR code with Authenticator and then enter the current OTP in the next step');
// Optionally store data.secret in your DB (encrypted) for Web2 fallback
}


async function handleSetOTP(){
const { signer } = await connectWallet();
const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
const otpHash = hashText(otp);
const tx = await contract.setOTP(otpHash);
await tx.wait();
alert('OTP hash set on-chain (expires shortly)');
}


async function handleAuthenticate(){
const { signer } = await connectWallet();
const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
const passwordHash = hashText(password);
const otpHash = hashText(otp);
const tx = await contract.authenticate(passwordHash, otpHash);
await tx.wait();
alert('Authenticate transaction sent — watch for LoginSuccessful or LoginFailed events in logs');
}


return (
<div style={{ padding: 24, fontFamily: 'Arial' }}>
<h2>2FA Blockchain Demo</h2>
<div>
<label>Username</label><br/>
<input value={username} onChange={e=>setUsername(e.target.value)} />
</div>
<div>
<label>Password</label><br/>
<input type="password" value={password} onChange={e=>setPassword(e.target.value)} />
</div>
<button onClick={handleRegister}>Register (on-chain)</button>


<hr/>
<h3>Generate TOTP Secret (scan QR)</h3>
<button onClick={handleCreateSecret}>Create TOTP Secret (backend)</button>
{qr && <div><img src={qr} alt="qr" style={{ width: 200 }} /></div>}


<div>
<label>Current OTP (from Authenticator)</label><br/>
<input value={otp} onChange={e=>setOtp(e.target.value)} />
</div>
<button onClick={handleSetOTP}>Set OTP (on-chain)</button>


<hr/>
<h3>Login / Authenticate</h3>
<button onClick={handleAuthenticate}>Authenticate (on-chain)</button>


</div>
);
}
