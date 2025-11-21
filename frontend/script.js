const API_URL = "http://localhost:5000/api/requests";

// Toggle show/hide date-time inputs for selected permission checkbox
document.querySelectorAll('input[name="permissionType"]').forEach(cb => {
    cb.addEventListener('change', () => {
        const group = document.getElementById(cb.value + "DateTime");
        if (group) group.style.display = cb.checked ? "flex" : "none";
    });
});

// ✅ REGISTER FORM HANDLER
if(document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = this.username.value.trim();
        const email = this.email.value.trim();
        const password = this.password.value.trim();
        const confirmPassword = this.confirmPassword.value.trim();
        const userType = this.userType.value;
        
        console.log('📝 Register attempt:', username, userType);
        
        if(!username || !email || !password) {
            showMessage("registerMessage", "Please fill all fields", "error");
            return;
        }
        
        if(password !== confirmPassword) {
            showMessage("registerMessage", "Passwords do not match!", "error");
            return;
        }
        
        if(password.length < 6) {
            showMessage("registerMessage", "Password must be at least 6 characters", "error");
            return;
        }
        
        const existingUser = localStorage.getItem('user_' + username);
        if(existingUser) {
            showMessage("registerMessage", "Username already exists!", "error");
            return;
        }
        
        const userData = {
            username: username,
            password: password,
            email: email,
            userType: userType,
            registeredAt: new Date().toISOString()
        };
        
        localStorage.setItem('user_' + username, JSON.stringify(userData));
        console.log('✅ Registration successful:', userData);
        
        showMessage("registerMessage", "✅ Registration successful! Redirecting to login...", "success");
        
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
    });
}

// ✅ LOGIN FORM HANDLER
if(document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = this.username.value.trim();
        const password = this.password.value.trim();
        const userType = this.userType.value;
        
        console.log('🔐 Login attempt:', username, userType);
        
        if(!username || !password) {
            showMessage("loginMessage", "Please enter username and password", "error");
            return;
        }
        
        const storedUserData = localStorage.getItem('user_' + username);
        
        if(!storedUserData) {
            showMessage("loginMessage", "❌ User not found! Please register first.", "error");
            return;
        }
        
        const userData = JSON.parse(storedUserData);
        
        if(userData.password !== password) {
            showMessage("loginMessage", "❌ Incorrect password!", "error");
            return;
        }
        
        if(userData.userType !== userType) {
            showMessage("loginMessage", `❌ This account is registered as ${userData.userType}, not ${userType}!`, "error");
            return;
        }
        
        // 🔥 CRITICAL FIX: Set facultyId = username
        const sessionData = {
            username: userData.username,
            email: userData.email,
            userType: userData.userType,
            facultyId: userData.username,  // ✅ This is the key!
            name: userData.username,
            loginTime: new Date().toISOString()
        };
        
        localStorage.setItem('currentUser', JSON.stringify(sessionData));
        console.log('✅ Login successful - facultyId:', sessionData.facultyId);
        
        showMessage("loginMessage", "✅ Login successful! Redirecting...", "success");
        
        setTimeout(() => {
            if(userType === 'faculty') {
                window.location.href = 'faculty.html';
            } else if(userType === 'hod') {
                window.location.href = 'hod.html';
            }
        }, 1000);
    });
}

// ✅ FACULTY FORM - FIXED: Uses logged-in user's facultyId
if(document.getElementById('facultyForm')) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    if(!currentUser.username || currentUser.userType !== 'faculty') {
        alert('⚠️ Please login as faculty first!');
        window.location.href = 'login.html';
    }
    
    // 🔥 AUTO-FILL Faculty ID field with logged-in username
    window.addEventListener('load', function() {
        const facultyIdField = document.querySelector('input[name="facultyId"]');
        if(facultyIdField && currentUser.facultyId) {
            facultyIdField.value = currentUser.facultyId;
            facultyIdField.readOnly = true;  // Make it read-only
            console.log('✅ Auto-filled Faculty ID:', currentUser.facultyId);
        }
    });
    
    document.getElementById('facultyForm').addEventListener('submit', async function (e) {
        e.preventDefault();
        
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        
        // 🔥 CRITICAL FIX: Always use the logged-in user's facultyId
        const facultyId = currentUser.facultyId || currentUser.username;
        const facultyName = this.facultyName.value.trim();
        const department = this.department.value;
        const contactNumber = this.contactNumber.value.trim();
        const reason = this.reason.value.trim();

        const permissions = [];
        const permissionDetails = {};
        document.querySelectorAll('input[name="permissionType"]:checked').forEach(cb => {
            permissions.push({ type: cb.value, label: cb.parentNode.textContent.trim() });
            const group = document.getElementById(cb.value + "DateTime");
            if(group){
                const inputs = group.querySelectorAll('input');
                permissionDetails[cb.value] = {};
                inputs.forEach(input => permissionDetails[cb.value][input.name] = input.value);
            }
        });

        if(!permissions.length){
            showMessage("facultyMessage", "Please select at least one permission type.", "error");
            return;
        }

        console.log('📤 Submitting request for facultyId:', facultyId);

        try{
            const response = await axios.post(API_URL, {
                facultyId: facultyId,  // ✅ Uses logged-in user's ID
                facultyName,
                department,
                contactNumber,
                permissions,
                permissionDetails,
                reason
            });
            
            console.log('✅ Server response:', response.data);
            
            // Update localStorage
            localStorage.setItem('currentUser', JSON.stringify({
                ...currentUser,
                facultyId: facultyId,
                name: facultyName,
                department: department,
                contactNumber: contactNumber,
                userType: 'faculty'
            }));
            
            console.log('✅ Request saved for facultyId:', facultyId);
            
            showMessage("facultyMessage", "✅ Request submitted successfully!", "success");
            this.reset();
            document.querySelectorAll('.datetime-group').forEach(g => g.style.display='none');
            
            setTimeout(() => {
                window.location.href = 'myrequests.html';
            }, 1000);
        }catch(err){
            console.error('❌ Error:', err);
            showMessage("facultyMessage", "❌ Submit failed! " + (err.message || 'Please check backend'), "error");
        }
    });
}

// ✅ HOD DASHBOARD
if(document.getElementById('hodPage')) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    if(!currentUser.username || currentUser.userType !== 'hod') {
        alert('⚠️ Please login as HOD first!');
        window.location.href = 'login.html';
    }
    
    window.onload = loadHODDashboard;
    if(document.getElementById('statusFilter')) document.getElementById('statusFilter').onchange = loadHODDashboard;
    if(document.getElementById('departmentFilter')) document.getElementById('departmentFilter').onchange = loadHODDashboard;

    async function loadHODDashboard(){
        try{
            const status = document.getElementById('statusFilter').value;
            const department = document.getElementById('departmentFilter').value;
            const res = await axios.get(API_URL, { params: { status, department } });
            const requests = res.data;
            
            document.getElementById('totalRequests').textContent = requests.length;
            document.getElementById('pendingRequests').textContent = requests.filter(r => r.status === "pending").length;
            document.getElementById('approvedRequests').textContent = requests.filter(r => r.status === "approved").length;
            document.getElementById('rejectedRequests').textContent = requests.filter(r => r.status === "rejected").length;

            const container = document.getElementById('requestsList');

            if(requests.length === 0){
                container.innerHTML = `<div class="request-item" style="text-align:center; color:#666; padding:40px;">No requests submitted yet</div>`;
                return;
            }

            container.innerHTML = requests.map(r => `
                <div class="request-item">
                    <h3>Request ID: ${r._id}</h3>
                    <p>Faculty: ${r.facultyName} (${r.facultyId})</p>
                    <p>Status: ${r.status}</p>
                    <p>Reason: ${r.reason}</p>
                    <p>Permissions: ${r.permissions.map(p => p.label).join(", ")}</p>
                    ${r.status === 'pending' ? `
                        <button class="btn-approve" onclick="updateRequestStatus('${r._id}', 'approved')">Approve</button>
                        <button class="btn-reject" onclick="updateRequestStatus('${r._id}', 'rejected')">Reject</button>
                    ` : ''}
                    ${r.message ? `<p>Message: ${r.message}</p>` : ''}
                </div>
            `).join('');
        }catch(err){
            console.error('❌ Error:', err);
            document.getElementById('requestsList').innerHTML = `<div class="request-item" style="color:red;">Error loading requests.</div>`;
        }
    }

    window.updateRequestStatus = async function(id, status){
        const message = prompt(`Enter message for ${status} request (optional):`);
        try{
            await axios.patch(`${API_URL}/${id}/status`, { status, message: message || '' });
            alert(`✅ Request ${status}!`);
            loadHODDashboard();
        }catch{
            alert("❌ Action failed!");
        }
    }
}

// ✅ MY REQUESTS PAGE - COMPLETE FIX
if(document.getElementById('myRequestsPage')) {
    window.onload = async function(){
        console.log('📋 Loading My Requests page...');
        
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        console.log('👤 Current User:', currentUser);
        console.log('🔑 Faculty ID:', currentUser.facultyId);
        
        if(!currentUser.username || currentUser.userType !== 'faculty'){
            document.getElementById('myRequestsList').innerHTML = `
                <div style="text-align:center; padding:40px;">
                    <h3>⚠️ Please Login First</h3>
                    <p>You need to login as faculty to view your requests.</p>
                    <button class="nav-btn" onclick="window.location.href='login.html'">
                        🔐 Go to Login
                    </button>
                </div>
            `;
            return;
        }
        
        const searchId = currentUser.facultyId || currentUser.username;
        console.log('🔍 Searching for requests with facultyId:', searchId);
        
        try {
            const res = await axios.get(`${API_URL}/faculty/${searchId}`);
            const requests = res.data;
            
            console.log(`✅ API Response: Found ${requests.length} requests`, requests);
            
            if(requests.length === 0){
                document.getElementById('myRequestsList').innerHTML = `
                    <div style="text-align:center; padding:40px;">
                        <h3>📋 No Requests Found</h3>
                        <p><strong>Your Faculty ID:</strong> ${searchId}</p>
                        <p><strong>Username:</strong> ${currentUser.username}</p>
                        <p style="color:#666;">You haven't submitted any requests yet.</p>
                        <p style="color:#999; font-size:0.9em;">When you submit a request, it will appear here automatically.</p>
                        <button class="nav-btn" onclick="window.location.href='faculty.html'" style="margin-top:20px;">
                            ➕ Submit New Request
                        </button>
                    </div>
                `;
                return;
            }
            
            document.getElementById('myRequestsList').innerHTML = requests.map(r => `
                <div class="request-item" style="border-left: 4px solid ${r.status==='approved'?'green':r.status==='rejected'?'red':'orange'};">
                    <div style="display:flex; justify-content:space-between; align-items:start;">
                        <div>
                            <h3>📄 Request #${r._id.substring(0,8).toUpperCase()}</h3>
                            <p style="color:#666; font-size:0.9em;">🕒 ${new Date(r.submittedAt).toLocaleString('en-IN')}</p>
                        </div>
                        <span style="padding:6px 16px; border-radius:20px; font-weight:bold; background:${r.status==='approved'?'#d1fae5':r.status==='rejected'?'#fee2e2':'#fef3c7'}; color:${r.status==='approved'?'#065f46':r.status==='rejected'?'#991b1b':'#92400e'};">
                            ${r.status.toUpperCase()}
                        </span>
                    </div>
                    <div style="margin-top:15px;">
                        <p><strong>🏫 Department:</strong> ${r.department}</p>
                        <p><strong>📞 Contact:</strong> ${r.contactNumber}</p>
                        <p><strong>✅ Permissions:</strong> ${r.permissions.map(p => p.label).join(', ')}</p>
                        <div style="background:#f9fafb; padding:12px; border-radius:8px; margin-top:10px;">
                            <strong>📝 Reason:</strong> ${r.reason}
                        </div>
                        ${r.message ? `
                            <div style="margin-top:15px; padding:12px; background:${r.status==='approved'?'#d1fae5':'#fee2e2'}; border-radius:8px; border-left:4px solid ${r.status==='approved'?'#10b981':'#ef4444'};">
                                <strong>💬 HOD Response:</strong> ${r.message}
                            </div>
                        ` : ''}
                    </div>
                </div>
            `).join('');
            
            console.log('✅ Displayed all requests successfully');
            
        }catch(error){
            console.error('❌ Error loading requests:', error);
            document.getElementById('myRequestsList').innerHTML = `
                <div style="text-align:center; padding:40px; color:red;">
                    <h3>❌ Error Loading Requests</h3>
                    <p><strong>Faculty ID:</strong> ${searchId}</p>
                    <p><strong>Error:</strong> ${error.message}</p>
                    <p style="margin-top:20px;">Please check:</p>
                    <ul style="text-align:left; display:inline-block; color:#666;">
                        <li>✅ MongoDB is running</li>
                        <li>✅ Backend server is running on port 5000</li>
                        <li>✅ API endpoint: GET /api/requests/faculty/${searchId}</li>
                    </ul>
                    <div style="margin-top:20px;">
                        <button class="nav-btn" onclick="location.reload()" style="margin:5px;">
                            🔄 Try Again
                        </button>
                        <button class="nav-btn" onclick="console.log('Faculty ID:', '${searchId}'); alert('Check console for Faculty ID')" style="margin:5px; background:#6b7280;">
                            🔍 Debug Info
                        </button>
                    </div>
                </div>
            `;
        }
    }
}

// Message show/hide function
function showMessage(id, message, type){
    const el = document.getElementById(id);
    if(!el) return;
    el.textContent = message;
    el.style.display = 'block';
    el.className = "message " + type;
    setTimeout(() => { el.style.display = 'none'; }, 3500);
}

// ✅ LOGOUT
function logout(){
    console.log('🚪 Logout button clicked');
    
    if(confirm('Are you sure you want to logout?')){
        const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const userName = user.name || user.username || 'User';
        
        localStorage.removeItem('currentUser');
        console.log('✅ Session cleared');
        
        alert(`✅ ${userName} logged out successfully!`);
        window.location.href = 'login.html';
    }
}
