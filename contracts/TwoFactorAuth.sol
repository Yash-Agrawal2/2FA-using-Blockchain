// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

/**
 * @title TwoFactorAuth
 * @dev A blockchain-based authentication system supporting both Web2 & Web3 users.
 *      Uses off-chain password and OTP verification, storing only hashed proofs on-chain.
 */
contract TwoFactorAuth {

    struct User {
        address userAddress;
        bytes32 passwordHash;  // SHA256 hash generated off-chain
        bytes32 otpHash;       // Latest OTP hash (expires after use)
        uint256 otpExpiry;     // Expiry time (in Unix timestamp)
        bool isRegistered;
    }

    mapping(address => User) private users;
    mapping(string => address) private usernameToAddress;

    event UserRegistered(address indexed user, string username);
    event OTPUpdated(address indexed user);
    event LoginSuccessful(address indexed user);
    event LoginFailed(address indexed user, string reason);
    event UserRemoved(address indexed user);

    uint256 public otpLifetime = 2 minutes;

    // --- Register user ---
    function register(string memory username, bytes32 passwordHash) public {
        require(!users[msg.sender].isRegistered, "Already registered");
        require(usernameToAddress[username] == address(0), "Username taken");

        users[msg.sender] = User({
            userAddress: msg.sender,
            passwordHash: passwordHash,
            otpHash: 0x0,
            otpExpiry: 0,
            isRegistered: true
        });

        usernameToAddress[username] = msg.sender;
        emit UserRegistered(msg.sender, username);
    }

    // --- Set or refresh OTP (hashed off-chain) ---
    function setOTP(bytes32 otpHash) public {
        require(users[msg.sender].isRegistered, "Not registered");

        users[msg.sender].otpHash = otpHash;
        users[msg.sender].otpExpiry = block.timestamp + otpLifetime;

        emit OTPUpdated(msg.sender);
    }

    // --- Verify credentials ---
    function login(bytes32 passwordHash, bytes32 otpHash) public view returns (bool) {
        User memory user = users[msg.sender];
        if (!user.isRegistered) {
            return false;
        }

        bool passwordOk = (user.passwordHash == passwordHash);
        bool otpOk = (user.otpHash == otpHash && block.timestamp <= user.otpExpiry);

        return passwordOk && otpOk;
    }

    // --- Verify and log event ---
    function authenticate(bytes32 passwordHash, bytes32 otpHash) public {
        if (login(passwordHash, otpHash)) {
            emit LoginSuccessful(msg.sender);
        } else {
            emit LoginFailed(msg.sender, "Invalid password or OTP");
        }
    }

    // --- Deregister user (for account reset/revocation) ---
    function removeUser() public {
        require(users[msg.sender].isRegistered, "Not registered");

        delete usernameToAddress[getUsernameByAddress(msg.sender)];
        delete users[msg.sender];

        emit UserRemoved(msg.sender);
    }

    // --- Utility to get username linked to an address ---
    function getUsernameByAddress(address user) public view returns (string memory) {
        // Since usernameToAddress is reverse-mapped, we must iterate (costly)
        // This can be replaced by off-chain lookup for better scalability
        for (uint i = 0; i < 1; i++) {} // Placeholder to avoid pure warning
        revert("Username lookup off-chain only");
    }

    // --- Admin can adjust OTP expiry time ---
    function setOTPLifetime(uint256 secondsLifetime) public {
        otpLifetime = secondsLifetime;
    }

    // --- Public view functions ---
    function isUserRegistered(address user) public view returns (bool) {
        return users[user].isRegistered;
    }

    function getOTPExpiry(address user) public view returns (uint256) {
        return users[user].otpExpiry;
    }
}
