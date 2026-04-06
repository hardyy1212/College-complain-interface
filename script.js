(() => {
  "use strict";

  const STORAGE_KEYS = {
    currentUser: "currentUser",
    legacyUser: "ccri_user",
    users: "users",
    complaints: "ccri_complaints",
    walkthroughResults: "ccri_walkthrough_results",
    walkthroughSession: "ccri_walkthrough_session",
    activityLog: "ccri_activity_log"
  };

  const STATUS_FLOW = Object.freeze([
    "Submitted",
    "Under Review",
    "In Progress",
    "Resolved"
  ]);

  const PRIORITY_META = Object.freeze({
    Low: { className: "priority-low", sortWeight: 1 },
    Medium: { className: "priority-medium", sortWeight: 2 },
    High: { className: "priority-high", sortWeight: 3 },
    Urgent: { className: "priority-urgent", sortWeight: 4 }
  });

  const CATEGORIES = Object.freeze([
    { id: "wifi", label: "WiFi", icon: "📶" },
    { id: "electricity", label: "Electricity", icon: "⚡" },
    { id: "plumbing", label: "Plumbing", icon: "🚿" },
    { id: "infrastructure", label: "Infrastructure", icon: "🏢" },
    { id: "others", label: "Others", icon: "❓" }
  ]);

  const WALKTHROUGH_STEP_MAP = Object.freeze({
    1: "Go to Submit",
    2: "Submit Complaint",
    3: "Go to Track",
    4: "Track Complaint",
    5: "Completed"
  });

  const SESSION_HOURS = 8;
  const REMEMBER_DAYS = 30;

  const appState = {
    timerHandle: null
  };

  document.addEventListener("DOMContentLoaded", initApp);

  function initApp() {
    migrateLegacyData();

    const page = document.body.dataset.page || "";

    initNavigation(page);
    initGlobalActions();

    const user = getCurrentUser();

    if (page === "login" && user) {
      window.location.href = "dashboard.html";
      return;
    }

    if (page !== "login" && !user) {
      window.location.href = "index.html";
      return;
    }

    if (user) {
      hydrateUserName(user);
      trackWalkthroughPageVisit(page);
    }

    switch (page) {
      case "login":
        initLoginPage();
        break;
      case "dashboard":
        initDashboardPage();
        break;
      case "submit":
        initSubmitPage();
        break;
      case "track":
        initTrackPage();
        break;
      case "walkthrough":
        initWalkthroughPage();
        break;
      default:
        break;
    }
  }

  function initNavigation(page) {
    const navLinks = document.querySelectorAll(".nav-link");
    navLinks.forEach((link) => {
      const active = link.dataset.page === page;
      link.classList.toggle("is-active", active);
      link.setAttribute("aria-current", active ? "page" : "false");
    });
  }

  function initGlobalActions() {
    const logoutButtons = document.querySelectorAll(".js-logout");
    logoutButtons.forEach((button) => {
      button.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEYS.currentUser);
        localStorage.removeItem(STORAGE_KEYS.legacyUser);
        showToast("Logged out successfully.", "info");
        setTimeout(() => {
          window.location.href = "index.html";
        }, 250);
      });
    });

    const resetButton = document.getElementById("resetDemoData");
    if (resetButton) {
      resetButton.addEventListener("click", () => {
        const confirmReset = window.confirm("Are you sure you want to reset all data?");
        if (!confirmReset) {
          return;
        }

        localStorage.removeItem(STORAGE_KEYS.currentUser);
        localStorage.removeItem(STORAGE_KEYS.legacyUser);
        localStorage.removeItem(STORAGE_KEYS.users);
        localStorage.removeItem(STORAGE_KEYS.complaints);
        localStorage.removeItem(STORAGE_KEYS.walkthroughResults);
        localStorage.removeItem(STORAGE_KEYS.walkthroughSession);
        localStorage.removeItem(STORAGE_KEYS.activityLog);
        showToast("All local data has been reset.", "warning");
      });
    }

    const exportButtons = document.querySelectorAll(".js-export-complaints");
    exportButtons.forEach((button) => {
      button.addEventListener("click", exportComplaintsAsJson);
    });
  }

  function initLoginPage() {
    const signInForm = document.getElementById("signInForm");
    const signUpForm = document.getElementById("signUpForm");
    const signInTab = document.getElementById("showSignInTab");
    const signUpTab = document.getElementById("showSignUpTab");
    const signInLink = document.getElementById("switchToSignIn");
    const signUpLink = document.getElementById("switchToSignUp");

    if (!signInForm || !signUpForm || !signInTab || !signUpTab || !signInLink || !signUpLink) {
      return;
    }

    const signInEmailInput = document.getElementById("signInEmail");
    const signInPasswordInput = document.getElementById("signInPassword");
    const rememberSessionInput = document.getElementById("rememberSession");

    const signUpNameInput = document.getElementById("signUpName");
    const signUpEmailInput = document.getElementById("signUpEmail");
    const signUpPhoneInput = document.getElementById("signUpPhone");
    const signUpDepartmentInput = document.getElementById("signUpDepartment");
    const signUpRoleInput = document.getElementById("signUpRole");
    const signUpCollegeIdInput = document.getElementById("signUpCollegeId");
    const signUpPasswordInput = document.getElementById("signUpPassword");
    const signUpConfirmPasswordInput = document.getElementById("signUpConfirmPassword");
    const acceptPolicyInput = document.getElementById("acceptPolicy");

    if (
      !signInEmailInput ||
      !signInPasswordInput ||
      !rememberSessionInput ||
      !signUpNameInput ||
      !signUpEmailInput ||
      !signUpPhoneInput ||
      !signUpDepartmentInput ||
      !signUpRoleInput ||
      !signUpCollegeIdInput ||
      !signUpPasswordInput ||
      !signUpConfirmPasswordInput ||
      !acceptPolicyInput
    ) {
      return;
    }

    const switchAuthMode = (mode) => {
      const showSignIn = mode === "signin";

      signInForm.classList.toggle("hidden", !showSignIn);
      signUpForm.classList.toggle("hidden", showSignIn);

      signInTab.classList.toggle("is-active", showSignIn);
      signUpTab.classList.toggle("is-active", !showSignIn);

      signInTab.setAttribute("aria-selected", showSignIn ? "true" : "false");
      signUpTab.setAttribute("aria-selected", showSignIn ? "false" : "true");

      const activeForm = showSignIn ? signInForm : signUpForm;
      if (typeof activeForm.animate === "function") {
        activeForm.animate(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "translateY(0)" }
          ],
          { duration: 220, easing: "ease" }
        );
      }
    };

    const bindToggle = (element, mode) => {
      element.addEventListener("click", (event) => {
        event.preventDefault();
        switchAuthMode(mode);
      });
    };

    bindToggle(signInTab, "signin");
    bindToggle(signUpTab, "signup");
    bindToggle(signInLink, "signin");
    bindToggle(signUpLink, "signup");

    signUpPasswordInput.addEventListener("input", () => {
      updatePasswordStrengthUI(signUpPasswordInput.value.trim());
    });

    signUpForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = signUpNameInput.value.trim();
      const email = signUpEmailInput.value.trim();
      const phone = signUpPhoneInput.value.trim();
      const department = signUpDepartmentInput.value;
      const role = signUpRoleInput.value;
      const collegeId = signUpCollegeIdInput.value.trim();
      const password = signUpPasswordInput.value;
      const confirmPassword = signUpConfirmPasswordInput.value;
      const acceptedPolicy = acceptPolicyInput.checked;

      if (!name || !email || !phone || !department || !role || !collegeId || !password || !confirmPassword) {
        showToast("Please complete all required sign-up fields.", "warning");
        return;
      }

      if (!isValidEmail(email) || !isLikelyCollegeEmail(email)) {
        showToast("Please enter a valid college email address.", "warning");
        return;
      }

      if (!isValidPhone(phone)) {
        showToast("Enter a valid 10-digit phone number.", "warning");
        return;
      }

      if (collegeId.length < 5) {
        showToast("College ID must be at least 5 characters.", "warning");
        return;
      }

      if (!isStrongPassword(password)) {
        showToast("Password must include upper, lower, number, and symbol (min 8 chars).", "warning");
        return;
      }

      if (password !== confirmPassword) {
        showToast("Password and confirm password do not match.", "warning");
        return;
      }

      if (!acceptedPolicy) {
        showToast("Please accept the portal usage policy.", "warning");
        return;
      }

      if (findUserByEmail(email)) {
        showToast("Email already registered. Please sign in.", "warning");
        switchAuthMode("signin");
        signInEmailInput.value = normalizeEmail(email);
        return;
      }

      const users = getUsers();
      users.push({
        id: generateUserId(),
        name,
        email: normalizeEmail(email),
        phone,
        department,
        role,
        collegeId: collegeId.toUpperCase(),
        passwordToken: encodePassword(password),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      saveUsers(users);

      showToast("Account created successfully. Please sign in.", "success");
      signInEmailInput.value = normalizeEmail(email);
      signUpForm.reset();
      updatePasswordStrengthUI("");
      switchAuthMode("signin");
    });

    signInForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const email = signInEmailInput.value.trim();
      const password = signInPasswordInput.value;
      const rememberMe = rememberSessionInput.checked;

      if (!email || !password) {
        showToast("Email and password are required.", "warning");
        return;
      }

      if (!isValidEmail(email)) {
        showToast("Please enter a valid email address.", "warning");
        return;
      }

      const registeredUser = findUserByEmail(email);
      if (!registeredUser) {
        showToast("User not found. Please sign up first.", "warning");
        return;
      }

      if (!isPasswordMatch(password, registeredUser.passwordToken)) {
        showToast("Invalid password. Please try again.", "warning");
        return;
      }

      setCurrentUser(createSessionUser(registeredUser, rememberMe));
      showToast("Login successful. Redirecting to dashboard...", "success");
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 350);
    });
  }

  function initDashboardPage() {
    const user = getCurrentUser();
    const listEl = document.getElementById("complaintList");
    const latestComplaintEl = document.getElementById("latestComplaint");
    const profileSummaryEl = document.getElementById("profileSummary");
    const categorySummaryEl = document.getElementById("categorySummary");
    const activityFeedEl = document.getElementById("activityFeed");

    if (!user || !listEl || !latestComplaintEl) {
      return;
    }

    if (profileSummaryEl) {
      renderProfileSummary(profileSummaryEl, user);
    }

    const filterSearch = document.getElementById("filterSearch");
    const filterStatus = document.getElementById("filterStatus");
    const filterCategory = document.getElementById("filterCategory");
    const filterPriority = document.getElementById("filterPriority");

    const filters = {
      search: "",
      status: "all",
      category: "all",
      priority: "all"
    };

    const render = () => {
      const complaints = getComplaints()
        .slice()
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      const filteredComplaints = applyComplaintFilters(complaints, filters);

      renderDashboardMetrics("dashboardMetrics", complaints);
      renderCategorySummary(categorySummaryEl, complaints);
      renderActivityFeed(activityFeedEl, getActivityLog());
      renderLatestComplaint(latestComplaintEl, filteredComplaints[0] || complaints[0] || null);

      if (filteredComplaints.length === 0) {
        listEl.innerHTML = "";
        const empty = document.createElement("article");
        empty.className = "empty-state";
        empty.innerHTML = "<h4>No complaints match your filters</h4><p>Try clearing one or more filters.</p>";
        listEl.appendChild(empty);
        return;
      }

      listEl.innerHTML = "";
      filteredComplaints.forEach((complaint) => {
        listEl.appendChild(buildComplaintCard(complaint));
      });
    };

    if (filterSearch) {
      filterSearch.addEventListener("input", () => {
        filters.search = filterSearch.value.trim().toLowerCase();
        render();
      });
    }

    if (filterStatus) {
      filterStatus.addEventListener("change", () => {
        filters.status = filterStatus.value;
        render();
      });
    }

    if (filterCategory) {
      filterCategory.addEventListener("change", () => {
        filters.category = filterCategory.value;
        render();
      });
    }

    if (filterPriority) {
      filterPriority.addEventListener("change", () => {
        filters.priority = filterPriority.value;
        render();
      });
    }

    listEl.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches(".js-next-status")) {
        return;
      }

      const complaintId = target.dataset.id;
      if (!complaintId) {
        return;
      }

      const result = advanceComplaintStatus(complaintId);
      if (!result.found) {
        showToast("Complaint not found.", "warning");
        return;
      }

      if (!result.advanced) {
        showToast("Complaint is already resolved.", "info");
      } else {
        addActivityLog({
          type: "status_update",
          complaintId,
          message: "Status moved to " + (result.complaint ? result.complaint.status : "next stage"),
          at: new Date().toISOString()
        });
        showToast("Complaint status updated.", "success");
      }

      render();
    });

    render();
  }

  function renderLatestComplaint(container, complaint) {
    if (!container) {
      return;
    }

    if (!complaint) {
      container.innerHTML = "<article class=\"empty-state\"><h4>No latest complaint</h4><p>Create a complaint to see quick summary here.</p></article>";
      return;
    }

    const category = getCategoryById(complaint.category);
    const statusLabel = complaint.status || STATUS_FLOW[complaint.statusIndex] || STATUS_FLOW[0];

    container.innerHTML = `
      <article class="detail-card">
        <p class="mono">${escapeHtml(complaint.id)}</p>
        <h4>${category.icon} ${category.label}</h4>
        <p><strong>Status:</strong> ${statusLabel}</p>
        <p><strong>Priority:</strong> <span class="priority-chip ${priorityClassName(complaint.priority)}">${escapeHtml(complaint.priority)}</span></p>
        <p><strong>Date:</strong> ${formatDate(complaint.timestamp)}</p>
        <p><strong>Location:</strong> ${escapeHtml(complaint.location)}</p>
        <p><strong>Issue Area:</strong> ${escapeHtml(complaint.issueArea)}</p>
        <p><strong>Description:</strong> ${escapeHtml(complaint.description)}</p>
        <div class="action-row">
          <a class="btn btn-ghost" href="track.html?id=${encodeURIComponent(complaint.id)}">Open in Track</a>
        </div>
      </article>
    `;
  }

  function initSubmitPage() {
    const user = getCurrentUser();
    const form = document.getElementById("complaintForm");
    const categoryGrid = document.getElementById("categoryGrid");

    if (!user || !form || !categoryGrid) {
      return;
    }

    const nameInput = document.getElementById("complaintName");
    const emailInput = document.getElementById("complaintEmail");
    const descriptionInput = document.getElementById("complaintDescription");
    const locationInput = document.getElementById("complaintLocation");
    const priorityInput = document.getElementById("complaintPriority");
    const issueAreaInput = document.getElementById("complaintIssueArea");
    const preferredDateInput = document.getElementById("complaintPreferredDate");
    const attachmentInput = document.getElementById("complaintAttachment");
    const anonymousInput = document.getElementById("complaintAnonymous");

    const submitResult = document.getElementById("submitResult");
    const newComplaintId = document.getElementById("newComplaintId");
    const trackNewComplaintLink = document.getElementById("trackNewComplaintLink");
    const submitRedirectText = document.getElementById("submitRedirectText");

    if (
      !nameInput ||
      !emailInput ||
      !descriptionInput ||
      !locationInput ||
      !priorityInput ||
      !issueAreaInput ||
      !preferredDateInput ||
      !attachmentInput ||
      !anonymousInput ||
      !submitResult ||
      !newComplaintId ||
      !trackNewComplaintLink ||
      !submitRedirectText
    ) {
      return;
    }

    nameInput.value = user.name;
    emailInput.value = user.email;

    let redirectTimer = null;
    let selectedCategory = "";

    renderCategoryCards(categoryGrid, selectedCategory, (categoryId) => {
      selectedCategory = categoryId;
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const description = descriptionInput.value.trim();
      const location = locationInput.value.trim();
      const priority = priorityInput.value;
      const issueArea = issueAreaInput.value;
      const preferredDate = preferredDateInput.value;
      const attachmentUrl = attachmentInput.value.trim();
      const isAnonymous = anonymousInput.checked;

      if (!name) {
        showToast("Name is required.", "warning");
        return;
      }

      if (!email) {
        showToast("Email is required.", "warning");
        return;
      }

      if (!selectedCategory) {
        showToast("Please select a category.", "warning");
        return;
      }

      if (!description) {
        showToast("Description is required.", "warning");
        return;
      }

      if (!location) {
        showToast("Location is required.", "warning");
        return;
      }

      if (!priority) {
        showToast("Please select priority.", "warning");
        return;
      }

      if (!issueArea) {
        showToast("Please select issue area.", "warning");
        return;
      }

      if (attachmentUrl && !isValidUrl(attachmentUrl)) {
        showToast("Attachment link must be a valid URL.", "warning");
        return;
      }

      const complaint = createComplaint(
        {
          name,
          email,
          category: selectedCategory,
          description,
          location,
          priority,
          issueArea,
          preferredDate,
          attachmentUrl,
          isAnonymous
        },
        user
      );

      addComplaint(complaint);
      addActivityLog({
        type: "complaint_submitted",
        complaintId: complaint.id,
        message: "New complaint submitted in " + getCategoryById(complaint.category).label,
        at: new Date().toISOString()
      });
      registerWalkthroughSubmission(complaint);

      newComplaintId.textContent = complaint.id;
      trackNewComplaintLink.href = "track.html?id=" + encodeURIComponent(complaint.id);
      submitResult.classList.remove("hidden");

      descriptionInput.value = "";
      locationInput.value = "";
      priorityInput.value = "";
      issueAreaInput.value = "";
      preferredDateInput.value = "";
      attachmentInput.value = "";
      anonymousInput.checked = false;

      selectedCategory = "";
      renderCategoryCards(categoryGrid, selectedCategory, (categoryId) => {
        selectedCategory = categoryId;
      });

      showToast("Complaint submitted successfully.", "success");

      if (redirectTimer) {
        clearInterval(redirectTimer);
      }

      let seconds = 3;
      submitRedirectText.textContent = "Redirecting to dashboard in " + seconds + " seconds...";
      redirectTimer = setInterval(() => {
        seconds -= 1;
        if (seconds <= 0) {
          clearInterval(redirectTimer);
          window.location.href = "dashboard.html";
          return;
        }
        submitRedirectText.textContent = "Redirecting to dashboard in " + seconds + " seconds...";
      }, 1000);
    });
  }

  function initTrackPage() {
    const trackForm = document.getElementById("trackForm");
    const idInput = document.getElementById("trackComplaintId");
    const resultEl = document.getElementById("trackResult");
    const emptyStateEl = document.getElementById("trackEmptyState");
    const recentIdsEl = document.getElementById("recentComplaintIds");

    if (!trackForm || !idInput || !resultEl || !emptyStateEl) {
      return;
    }

    const user = getCurrentUser();

    // Redundant call keeps walkthrough progression robust across refresh/navigation edge-cases.
    trackWalkthroughPageVisit("track");

    if (recentIdsEl && user) {
      renderRecentComplaintIds(recentIdsEl, user, (complaintId) => {
        idInput.value = complaintId;
        tryTrackComplaint(complaintId);
      });
    }

    const showEmptyState = (title, text) => {
      emptyStateEl.innerHTML = `<h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p>`;
      emptyStateEl.classList.remove("hidden");
      resultEl.classList.add("hidden");
    };

    const renderComplaint = (complaint) => {
      const category = getCategoryById(complaint.category);
      const statusLabel = complaint.status || STATUS_FLOW[complaint.statusIndex] || STATUS_FLOW[0];
      const reporterName = complaint.isAnonymous ? "Anonymous Reporter" : complaint.name;

      resultEl.innerHTML = `
        <div class="track-details">
          <h3>Complaint Details</h3>
          <div class="details-grid">
            <article class="detail-card"><strong>ID</strong><p class="mono">${escapeHtml(complaint.id)}</p></article>
            <article class="detail-card"><strong>Reported By</strong><p>${escapeHtml(reporterName)}</p></article>
            <article class="detail-card"><strong>Email</strong><p>${escapeHtml(complaint.email)}</p></article>
            <article class="detail-card"><strong>Category</strong><p>${category.icon} ${category.label}</p></article>
            <article class="detail-card"><strong>Priority</strong><p><span class="priority-chip ${priorityClassName(complaint.priority)}">${escapeHtml(complaint.priority)}</span></p></article>
            <article class="detail-card"><strong>Date</strong><p>${formatDate(complaint.timestamp)}</p></article>
            <article class="detail-card"><strong>Location</strong><p>${escapeHtml(complaint.location)}</p></article>
            <article class="detail-card"><strong>Issue Area</strong><p>${escapeHtml(complaint.issueArea)}</p></article>
            <article class="detail-card"><strong>Status</strong><p>${statusLabel}</p></article>
            <article class="detail-card"><strong>Preferred Date</strong><p>${complaint.preferredDate ? formatDateOnly(complaint.preferredDate) : "-"}</p></article>
          </div>
          <p><strong>Description:</strong> ${escapeHtml(complaint.description)}</p>
          <p><strong>Attachment:</strong> ${complaint.attachmentUrl ? `<a href="${escapeHtml(complaint.attachmentUrl)}" target="_blank" rel="noopener noreferrer">Open Link</a>` : "-"}</p>
          ${buildWorkflowMarkup(complaint.statusIndex)}
          ${buildComplaintHistoryMarkup(complaint.history)}
          <div class="action-row">
            <button class="btn btn-secondary js-track-next-status" data-id="${escapeHtml(complaint.id)}" type="button" ${complaint.statusIndex >= STATUS_FLOW.length - 1 ? "disabled" : ""}>Next Status</button>
          </div>
        </div>
      `;

      emptyStateEl.classList.add("hidden");
      resultEl.classList.remove("hidden");
    };

    function tryTrackComplaint(complaintId) {
      const complaint = getComplaintById(complaintId);
      if (!complaint) {
        registerWalkthroughTrackAttempt(complaintId, false);
        showEmptyState("Invalid Complaint ID", "Complaint not found. Please check the ID and try again.");
        showToast("Complaint ID not found.", "warning");
        return;
      }

      renderComplaint(complaint);
      registerWalkthroughTrackAttempt(complaintId, true);
    }

    trackForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const complaintId = idInput.value.trim();
      if (!complaintId) {
        showToast("Enter a complaint ID.", "warning");
        showEmptyState("Enter ID to view complaint", "Use a valid complaint ID to see details and workflow status.");
        return;
      }
      tryTrackComplaint(complaintId);
    });

    resultEl.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches(".js-track-next-status")) {
        return;
      }

      const complaintId = target.dataset.id;
      if (!complaintId) {
        return;
      }

      const result = advanceComplaintStatus(complaintId);
      if (!result.found) {
        showToast("Complaint not found.", "warning");
        return;
      }

      if (!result.advanced) {
        showToast("Complaint is already resolved.", "info");
      } else {
        addActivityLog({
          type: "status_update",
          complaintId,
          message: "Status moved to " + (result.complaint ? result.complaint.status : "next stage"),
          at: new Date().toISOString()
        });
        showToast("Status moved to next step.", "success");
      }

      const latest = getComplaintById(complaintId);
      if (latest) {
        renderComplaint(latest);
      }
    });

    const session = getWalkthroughSession();
    if (session && session.active && session.expectedStep >= 4 && session.complaintId) {
      idInput.value = session.complaintId;
      showToast("Walkthrough Step 4: track the generated complaint ID.", "info");
    }

    const params = new URLSearchParams(window.location.search);
    const fromQueryId = params.get("id");
    if (fromQueryId) {
      idInput.value = fromQueryId;
      tryTrackComplaint(fromQueryId);
      return;
    }

    showEmptyState("Enter ID to view complaint", "Use a valid complaint ID to see details, workflow timeline, and status progress.");
  }

  function initWalkthroughPage() {
    const startButton = document.getElementById("startWalkthroughBtn");
    const sessionPanel = document.getElementById("walkthroughSession");
    const resultPanel = document.getElementById("walkthroughResult");
    const timerEl = document.getElementById("walkthroughTimer");
    const liveStatusEl = document.getElementById("walkthroughLiveStatus");
    const ratingInput = document.getElementById("walkthroughRating");
    const clearMetricsButton = document.getElementById("clearWalkthroughData");

    renderWalkthroughMetrics("walkthroughMetrics");

    if (!startButton || !sessionPanel || !resultPanel || !timerEl || !liveStatusEl || !ratingInput) {
      return;
    }

    const refreshWalkthroughUI = () => {
      const session = getWalkthroughSession();
      const latestResult = getLatestWalkthroughResult();

      setWalkthroughStepState("walkStep1", session ? session.completedSteps.includes(1) : false, session ? session.expectedStep === 1 : false);
      setWalkthroughStepState("walkStep2", session ? session.completedSteps.includes(2) : false, session ? session.expectedStep === 2 : false);
      setWalkthroughStepState("walkStep3", session ? session.completedSteps.includes(3) : false, session ? session.expectedStep === 3 : false);
      setWalkthroughStepState("walkStep4", session ? session.completedSteps.includes(4) : false, session ? session.expectedStep === 4 : false);

      if (session && session.active) {
        sessionPanel.classList.remove("hidden");
        liveStatusEl.innerHTML = `
          <article class="detail-card"><strong>Current Step</strong><p>${WALKTHROUGH_STEP_MAP[session.expectedStep] || "Completed"}</p></article>
          <article class="detail-card"><strong>Mistakes</strong><p>${session.errors}</p></article>
          <article class="detail-card"><strong>Generated Complaint ID</strong><p class="mono">${session.complaintId ? escapeHtml(session.complaintId) : "-"}</p></article>
          <article class="detail-card"><strong>Required Category</strong><p>WiFi</p></article>
        `;

        ratingInput.value = String(session.rating || 4);
        resultPanel.classList.add("hidden");
        startWalkthroughTimer(session.startTimeMs);
      } else {
        stopWalkthroughTimer();
        sessionPanel.classList.add("hidden");
        updateTimerText(latestResult ? latestResult.timeMs : 0);

        if (latestResult) {
          resultPanel.innerHTML = `
            <h3>Last Walkthrough Result</h3>
            <p><strong>Completion Time:</strong> ${formatDuration(latestResult.timeMs)}</p>
            <p><strong>Errors:</strong> ${latestResult.errorCount}</p>
            <p><strong>User Rating:</strong> ${latestResult.rating}/5</p>
            <p><strong>Outcome:</strong> ${latestResult.success ? "Success" : "Failure"}</p>
          `;
          resultPanel.classList.remove("hidden");
        } else {
          resultPanel.classList.add("hidden");
        }
      }

      renderWalkthroughMetrics("walkthroughMetrics");
    };

    startButton.addEventListener("click", () => {
      const rating = clampNumber(Number(ratingInput.value), 1, 5);
      const activeSession = getWalkthroughSession();
      if (activeSession && activeSession.active) {
        const restart = window.confirm("A walkthrough session is already running. Start a new one?");
        if (!restart) {
          return;
        }
      }

      const session = createWalkthroughSession(rating);
      saveWalkthroughSession(session);
      showToast("Walkthrough test started. Step 1: Go to Submit page.", "info");
      refreshWalkthroughUI();
    });

    ratingInput.addEventListener("change", () => {
      const session = getWalkthroughSession();
      if (!session || !session.active) {
        return;
      }
      session.rating = clampNumber(Number(ratingInput.value), 1, 5);
      saveWalkthroughSession(session);
    });

    if (clearMetricsButton) {
      clearMetricsButton.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEYS.walkthroughResults);
        refreshWalkthroughUI();
        showToast("Walkthrough metrics cleared.", "warning");
      });
    }

    refreshWalkthroughUI();
  }

  function startWalkthroughTimer(startTimeMs) {
    if (!Number.isFinite(startTimeMs)) {
      updateTimerText(0);
      return;
    }

    stopWalkthroughTimer();
    updateTimerText(Date.now() - startTimeMs);

    appState.timerHandle = setInterval(() => {
      const session = getWalkthroughSession();
      if (!session || !session.active) {
        stopWalkthroughTimer();
        return;
      }
      updateTimerText(Date.now() - session.startTimeMs);
    }, 1000);
  }

  function stopWalkthroughTimer() {
    if (appState.timerHandle) {
      clearInterval(appState.timerHandle);
      appState.timerHandle = null;
    }
  }

  function setWalkthroughStepState(stepId, completed, active) {
    const stepEl = document.getElementById(stepId);
    if (!stepEl) {
      return;
    }
    stepEl.classList.toggle("is-complete", completed);
    stepEl.classList.toggle("is-active", active);
  }

  function trackWalkthroughPageVisit(page) {
    const session = getWalkthroughSession();
    if (!session || !session.active) {
      return;
    }

    let changed = false;
    if (page === "submit" && session.expectedStep === 1) {
      session.completedSteps = appendUnique(session.completedSteps, 1);
      session.expectedStep = 2;
      changed = true;
      showToast("Walkthrough Step 1 complete. Now submit a WiFi complaint.", "info");
    }

    if (page === "track" && session.expectedStep === 3) {
      session.completedSteps = appendUnique(session.completedSteps, 3);
      session.expectedStep = 4;
      changed = true;
      showToast("Walkthrough Step 3 complete. Track the same complaint ID.", "info");
    }

    if (changed) {
      saveWalkthroughSession(session);
    }
  }

  function createWalkthroughSession(rating) {
    return {
      active: true,
      startedAt: new Date().toISOString(),
      startTimeMs: Date.now(),
      expectedStep: 1,
      completedSteps: [],
      errors: 0,
      complaintId: "",
      complaintCategory: "",
      rating: clampNumber(Number(rating), 1, 5)
    };
  }

  function registerWalkthroughSubmission(complaint) {
    const session = getWalkthroughSession();
    if (!session || !session.active) {
      return;
    }

    if (session.expectedStep !== 2) {
      session.errors += 1;
      showToast("Walkthrough mistake recorded: complaint submitted out of sequence.", "warning");
    }

    if (complaint.category !== "wifi") {
      session.errors += 1;
      showToast("Walkthrough mistake recorded: expected WiFi category.", "warning");
    }

    session.completedSteps = appendUnique(session.completedSteps, 1);
    session.completedSteps = appendUnique(session.completedSteps, 2);
    session.expectedStep = 3;
    session.complaintId = complaint.id;
    session.complaintCategory = complaint.category;

    saveWalkthroughSession(session);
    showToast("Walkthrough Step 2 complete. Next: go to Track page.", "info");
  }

  function registerWalkthroughTrackAttempt(enteredId, complaintFound) {
    const session = getWalkthroughSession();
    if (!session || !session.active) {
      return;
    }

    if (session.expectedStep === 3) {
      session.completedSteps = appendUnique(session.completedSteps, 3);
      session.expectedStep = 4;
    }

    if (session.expectedStep < 4) {
      session.errors += 1;
      saveWalkthroughSession(session);
      showToast("Walkthrough mistake recorded: track attempted before reaching Step 4.", "warning");
      return;
    }

    if (!complaintFound) {
      session.errors += 1;
      saveWalkthroughSession(session);
      return;
    }

    const entered = String(enteredId || "").trim().toUpperCase();
    const expected = String(session.complaintId || "").trim().toUpperCase();
    if (!expected || entered !== expected) {
      session.errors += 1;
      saveWalkthroughSession(session);
      showToast("Walkthrough mistake recorded: complaint ID mismatch.", "warning");
      return;
    }

    completeWalkthroughSession(session);
  }

  function completeWalkthroughSession(session) {
    session.completedSteps = appendUnique(session.completedSteps, 4);
    session.expectedStep = 5;
    session.active = false;

    const elapsed = Math.max(0, Date.now() - session.startTimeMs);
    const completedAllSteps = [1, 2, 3, 4].every((step) => session.completedSteps.includes(step));

    const result = {
      id: "WT-" + Date.now(),
      completedAt: new Date().toISOString(),
      timeMs: elapsed,
      errorCount: session.errors,
      rating: clampNumber(Number(session.rating), 1, 5),
      success: session.errors === 0 && session.complaintCategory === "wifi" && completedAllSteps
    };

    const results = getWalkthroughResults();
    results.push(result);
    saveWalkthroughResults(results);
    clearWalkthroughSession();

    if (result.success) {
      showToast("Walkthrough completed successfully.", "success");
    } else {
      showToast("Walkthrough completed with recorded mistakes.", "warning");
    }
  }

  function renderDashboardMetrics(containerId, complaints) {
    const container = document.getElementById(containerId);
    if (!container) {
      return;
    }

    const items = Array.isArray(complaints) ? complaints : [];
    const total = items.length;
    const resolved = items.filter((entry) => entry.statusIndex >= STATUS_FLOW.length - 1).length;
    const urgentOpen = items.filter((entry) => entry.priority === "Urgent" && entry.statusIndex < STATUS_FLOW.length - 1).length;
    const avgProgress = total > 0 ? Math.round(average(items.map((entry) => (entry.statusIndex / (STATUS_FLOW.length - 1)) * 100))) : 0;

    const walkthroughResults = getWalkthroughResults();
    const completionRate = walkthroughResults.length > 0
      ? Math.round((walkthroughResults.filter((entry) => entry.success).length / walkthroughResults.length) * 100)
      : 0;

    container.innerHTML = `
      <article class="metric-card">
        <p class="metric-label">Total Complaints</p>
        <p class="metric-value">${total}</p>
        <p class="metric-note">All-time locally stored records</p>
      </article>
      <article class="metric-card">
        <p class="metric-label">Resolved</p>
        <p class="metric-value">${resolved}</p>
        <p class="metric-note">${total > 0 ? Math.round((resolved / total) * 100) : 0}% closure rate</p>
      </article>
      <article class="metric-card">
        <p class="metric-label">Urgent Open</p>
        <p class="metric-value">${urgentOpen}</p>
        <p class="metric-note">Needs immediate attention</p>
      </article>
      <article class="metric-card">
        <p class="metric-label">Average Progress</p>
        <p class="metric-value">${avgProgress}%</p>
        <p class="metric-note">Across all complaints</p>
      </article>
      <article class="metric-card">
        <p class="metric-label">Walkthrough Success</p>
        <p class="metric-value">${completionRate}%</p>
        <p class="metric-note">Usability benchmark</p>
      </article>
    `;
  }

  function renderWalkthroughMetrics(containerId) {
    const container = document.getElementById(containerId);
    if (!container) {
      return;
    }

    const results = getWalkthroughResults();
    const total = results.length;
    const successful = results.filter((entry) => entry.success).length;

    const completionRate = total > 0 ? Math.round((successful / total) * 100) : 0;
    const avgTime = total > 0 ? average(results.map((entry) => entry.timeMs)) : 0;
    const avgErrors = total > 0 ? average(results.map((entry) => entry.errorCount)) : 0;
    const avgRating = total > 0 ? average(results.map((entry) => entry.rating)) : 0;

    const latest = getLatestWalkthroughResult();

    container.innerHTML = `
      <article class="metric-card">
        <p class="metric-label">Task Completion Rate</p>
        <p class="metric-value">${completionRate}%</p>
        <p class="metric-note">Latest outcome: ${latest ? (latest.success ? "Success" : "Failure") : "No test yet"}</p>
      </article>
      <article class="metric-card">
        <p class="metric-label">Time Taken</p>
        <p class="metric-value">${latest ? formatDuration(latest.timeMs) : "--:--"}</p>
        <p class="metric-note">Average: ${total > 0 ? formatDuration(avgTime) : "--:--"}</p>
      </article>
      <article class="metric-card">
        <p class="metric-label">Error Count</p>
        <p class="metric-value">${latest ? latest.errorCount : 0}</p>
        <p class="metric-note">Average: ${avgErrors.toFixed(1)}</p>
      </article>
      <article class="metric-card">
        <p class="metric-label">User Rating</p>
        <p class="metric-value">${latest ? latest.rating.toFixed(1) : "0.0"}</p>
        <p class="metric-note">Average: ${avgRating.toFixed(1)} / 5</p>
      </article>
    `;
  }

  function getLatestWalkthroughResult() {
    const results = getWalkthroughResults();
    return results.length > 0 ? results[results.length - 1] : null;
  }

  function buildComplaintCard(complaint) {
    const article = document.createElement("article");
    const category = getCategoryById(complaint.category);
    const statusLabel = complaint.status || STATUS_FLOW[complaint.statusIndex] || STATUS_FLOW[0];

    article.className = "complaint-card";
    article.innerHTML = `
      <div class="complaint-head">
        <div class="complaint-meta">
          <h4>${category.icon} ${category.label}</h4>
          <p class="mono">${escapeHtml(complaint.id)}</p>
        </div>
        <span class="status-badge ${statusClassName(complaint.statusIndex)}">${statusLabel}</span>
      </div>
      <div class="action-row complaint-tags">
        <span class="priority-chip ${priorityClassName(complaint.priority)}">${escapeHtml(complaint.priority)}</span>
        <span class="tag-chip">${escapeHtml(complaint.issueArea)}</span>
      </div>
      <p class="caption">Date: ${formatDate(complaint.timestamp)}</p>
      <p><strong>Reporter:</strong> ${escapeHtml(complaint.isAnonymous ? "Anonymous Reporter" : complaint.name)}</p>
      <p><strong>Location:</strong> ${escapeHtml(complaint.location)}</p>
      <p><strong>Description:</strong> ${escapeHtml(complaint.description)}</p>
      ${buildWorkflowMarkup(complaint.statusIndex)}
      <div class="action-row">
        <a class="btn btn-ghost" href="track.html?id=${encodeURIComponent(complaint.id)}">Track</a>
        <button class="btn btn-secondary js-next-status" data-id="${escapeHtml(complaint.id)}" type="button" ${complaint.statusIndex >= STATUS_FLOW.length - 1 ? "disabled" : ""}>Next Status</button>
      </div>
    `;
    return article;
  }

  function buildWorkflowMarkup(statusIndex) {
    const safeIndex = clampNumber(statusIndex, 0, STATUS_FLOW.length - 1);
    const timeline = STATUS_FLOW.map((step, index) => {
      const className = index < safeIndex ? "timeline-step done" : index === safeIndex ? "timeline-step active" : "timeline-step";
      return `<li class="${className}">${step}</li>`;
    }).join("");

    return `
      <div class="workflow-block">
        <div class="status-line">
          <span>Current: <strong>${STATUS_FLOW[safeIndex]}</strong></span>
          <span>${Math.round((safeIndex / (STATUS_FLOW.length - 1)) * 100)}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill progress-${safeIndex}"></div>
        </div>
        <ol class="timeline">${timeline}</ol>
      </div>
    `;
  }

  function buildComplaintHistoryMarkup(history) {
    const rows = Array.isArray(history) ? history.slice(-5).reverse() : [];

    if (rows.length === 0) {
      return "";
    }

    const items = rows
      .map((entry) => `<li><strong>${escapeHtml(entry.status || "Update")}</strong> - ${formatDate(entry.at)}${entry.note ? " <span class=\"caption\">(" + escapeHtml(entry.note) + ")</span>" : ""}</li>`)
      .join("");

    return `
      <div class="history-block">
        <h4>Status History</h4>
        <ul class="history-list">${items}</ul>
      </div>
    `;
  }

  function renderCategoryCards(container, selectedId, onSelect) {
    container.innerHTML = "";
    CATEGORIES.forEach((category) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-card" + (category.id === selectedId ? " is-selected" : "");
      button.innerHTML = `<span class="category-icon">${category.icon}</span><span class="category-label">${category.label}</span>`;
      button.setAttribute("aria-pressed", category.id === selectedId ? "true" : "false");

      button.addEventListener("click", () => {
        onSelect(category.id);
        renderCategoryCards(container, category.id, onSelect);
      });

      container.appendChild(button);
    });
  }

  function renderProfileSummary(container, user) {
    if (!container || !user) {
      return;
    }

    container.innerHTML = `
      <article class="detail-card"><strong>Name</strong><p>${escapeHtml(user.name)}</p></article>
      <article class="detail-card"><strong>Email</strong><p>${escapeHtml(user.email)}</p></article>
      <article class="detail-card"><strong>Role</strong><p>${escapeHtml(user.role || "User")}</p></article>
      <article class="detail-card"><strong>Department</strong><p>${escapeHtml(user.department || "-")}</p></article>
      <article class="detail-card"><strong>College ID</strong><p>${escapeHtml(user.collegeId || "-")}</p></article>
      <article class="detail-card"><strong>Phone</strong><p>${escapeHtml(user.phone || "-")}</p></article>
    `;
  }

  function renderCategorySummary(container, complaints) {
    if (!container) {
      return;
    }

    const items = Array.isArray(complaints) ? complaints : [];
    const total = items.length || 1;

    container.innerHTML = "";
    CATEGORIES.forEach((category) => {
      const count = items.filter((entry) => entry.category === category.id).length;
      const ratio = Math.round((count / total) * 100);

      const card = document.createElement("article");
      card.className = "summary-card";
      card.innerHTML = `
        <h4>${category.icon} ${category.label}</h4>
        <p class="metric-value">${count}</p>
        <p class="caption">${ratio}% of total</p>
      `;
      container.appendChild(card);
    });
  }

  function renderActivityFeed(container, logs) {
    if (!container) {
      return;
    }

    const latest = Array.isArray(logs) ? logs.slice(0, 8) : [];

    if (latest.length === 0) {
      container.innerHTML = "<article class=\"empty-state\"><h4>No recent activity</h4><p>Activities appear when complaints are submitted or statuses change.</p></article>";
      return;
    }

    container.innerHTML = latest
      .map(
        (entry) => `
          <article class="activity-item">
            <p><strong>${escapeHtml(entry.message || "Activity")}</strong></p>
            <p class="caption">${entry.complaintId ? "Complaint: " + escapeHtml(entry.complaintId) + " | " : ""}${formatDate(entry.at)}</p>
          </article>
        `
      )
      .join("");
  }

  function renderRecentComplaintIds(container, user, onSelect) {
    const complaints = getComplaints()
      .filter((entry) => entry.reporterId && user.userId && entry.reporterId === user.userId)
      .slice()
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 8);

    if (complaints.length === 0) {
      container.innerHTML = "<p class=\"caption\">No complaints filed by your account yet.</p>";
      return;
    }

    container.innerHTML = "";
    complaints.forEach((entry) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.textContent = entry.id;
      button.addEventListener("click", () => onSelect(entry.id));
      container.appendChild(button);
    });
  }

  function applyComplaintFilters(complaints, filters) {
    return complaints.filter((entry) => {
      if (filters.status !== "all" && entry.status !== filters.status) {
        return false;
      }

      if (filters.category !== "all" && entry.category !== filters.category) {
        return false;
      }

      if (filters.priority !== "all" && entry.priority !== filters.priority) {
        return false;
      }

      if (!filters.search) {
        return true;
      }

      const haystack = [entry.id, entry.description, entry.location, entry.issueArea, entry.name]
        .map((value) => String(value || "").toLowerCase())
        .join(" ");

      return haystack.includes(filters.search);
    });
  }

  function createComplaint(payload, user) {
    const timestamp = new Date().toISOString();
    const cleanPriority = sanitizePriority(payload.priority);

    return {
      id: generateComplaintId(),
      reporterId: user.userId || "",
      name: payload.name,
      email: normalizeEmail(payload.email),
      category: payload.category,
      description: payload.description,
      location: payload.location,
      priority: cleanPriority,
      issueArea: payload.issueArea,
      preferredDate: payload.preferredDate || "",
      attachmentUrl: payload.attachmentUrl || "",
      isAnonymous: Boolean(payload.isAnonymous),
      status: STATUS_FLOW[0],
      statusIndex: 0,
      timestamp,
      createdAt: timestamp,
      updatedAt: timestamp,
      history: [
        {
          status: STATUS_FLOW[0],
          at: timestamp,
          note: "Complaint submitted"
        }
      ]
    };
  }

  function generateComplaintId() {
    const randomPart = Math.floor(100 + Math.random() * 900);
    return "CMP-" + Date.now() + "-" + randomPart;
  }

  function generateUserId() {
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return "USR-" + Date.now() + "-" + randomPart;
  }

  function addComplaint(complaint) {
    const complaints = getComplaints();
    complaints.push(normalizeComplaint(complaint));
    saveComplaints(complaints);
  }

  function advanceComplaintStatus(complaintId) {
    const normalizedId = complaintId.trim().toUpperCase();
    let found = false;
    let advanced = false;
    let updatedComplaint = null;

    const complaints = getComplaints().map((complaint) => {
      if (complaint.id.trim().toUpperCase() !== normalizedId) {
        return complaint;
      }

      found = true;

      if (complaint.statusIndex >= STATUS_FLOW.length - 1) {
        updatedComplaint = complaint;
        return complaint;
      }

      const nextIndex = complaint.statusIndex + 1;
      advanced = true;

      updatedComplaint = {
        ...complaint,
        statusIndex: nextIndex,
        status: STATUS_FLOW[nextIndex],
        updatedAt: new Date().toISOString(),
        history: appendHistory(complaint.history, {
          status: STATUS_FLOW[nextIndex],
          at: new Date().toISOString(),
          note: "Status moved to " + STATUS_FLOW[nextIndex]
        })
      };

      return updatedComplaint;
    });

    if (found) {
      saveComplaints(complaints);
    }

    return { found, advanced, complaint: updatedComplaint };
  }

  function getComplaintById(complaintId) {
    const normalizedId = complaintId.trim().toUpperCase();
    return getComplaints().find((complaint) => complaint.id.trim().toUpperCase() === normalizedId) || null;
  }

  function getCategoryById(categoryId) {
    return CATEGORIES.find((category) => category.id === categoryId) || CATEGORIES[CATEGORIES.length - 1];
  }

  function statusClassName(statusIndex) {
    if (statusIndex <= 0) {
      return "status-submitted";
    }
    if (statusIndex === 1) {
      return "status-review";
    }
    if (statusIndex === 2) {
      return "status-progress";
    }
    return "status-resolved";
  }

  function priorityClassName(priority) {
    const cleanPriority = sanitizePriority(priority);
    return PRIORITY_META[cleanPriority].className;
  }

  function sanitizePriority(priority) {
    if (PRIORITY_META[String(priority)]) {
      return String(priority);
    }
    return "Medium";
  }

  function appendHistory(history, entry) {
    const list = Array.isArray(history) ? history.slice() : [];
    list.push({
      status: String(entry.status || "Update"),
      at: entry.at || new Date().toISOString(),
      note: String(entry.note || "")
    });
    return list;
  }

  function normalizeComplaint(rawComplaint) {
    const fallbackStatus = STATUS_FLOW.indexOf(rawComplaint.status || STATUS_FLOW[0]);
    const statusIndex = Number.isInteger(rawComplaint.statusIndex) ? rawComplaint.statusIndex : fallbackStatus;
    const safeStatusIndex = clampNumber(statusIndex, 0, STATUS_FLOW.length - 1);
    const timestamp = rawComplaint.timestamp || rawComplaint.createdAt || new Date().toISOString();

    const history = Array.isArray(rawComplaint.history)
      ? rawComplaint.history
          .map((entry) => ({
            status: String(entry.status || STATUS_FLOW[0]),
            at: entry.at || timestamp,
            note: String(entry.note || "")
          }))
          .filter((entry) => entry.status)
      : [
          {
            status: STATUS_FLOW[safeStatusIndex],
            at: timestamp,
            note: "Complaint submitted"
          }
        ];

    return {
      id: String(rawComplaint.id || generateComplaintId()),
      reporterId: String(rawComplaint.reporterId || ""),
      name: String(rawComplaint.name || "Unknown"),
      email: normalizeEmail(String(rawComplaint.email || "")),
      category: String(rawComplaint.category || "others"),
      description: String(rawComplaint.description || ""),
      location: String(rawComplaint.location || ""),
      priority: sanitizePriority(rawComplaint.priority),
      issueArea: String(rawComplaint.issueArea || "Campus Common Area"),
      preferredDate: String(rawComplaint.preferredDate || ""),
      attachmentUrl: String(rawComplaint.attachmentUrl || ""),
      isAnonymous: Boolean(rawComplaint.isAnonymous),
      statusIndex: safeStatusIndex,
      status: STATUS_FLOW[safeStatusIndex],
      timestamp,
      createdAt: timestamp,
      updatedAt: rawComplaint.updatedAt || timestamp,
      history
    };
  }

  function getComplaints() {
    const data = readStorageArray(STORAGE_KEYS.complaints);
    return data.map((entry) => normalizeComplaint(entry));
  }

  function saveComplaints(complaints) {
    writeStorage(STORAGE_KEYS.complaints, complaints);
  }

  function getWalkthroughResults() {
    const data = readStorageArray(STORAGE_KEYS.walkthroughResults);
    return data
      .map((entry) => ({
        id: String(entry.id || ""),
        completedAt: String(entry.completedAt || new Date().toISOString()),
        timeMs: Number(entry.timeMs) || 0,
        errorCount: Number(entry.errorCount) || 0,
        rating: clampNumber(Number(entry.rating) || 0, 1, 5),
        success: Boolean(entry.success)
      }))
      .filter((entry) => entry.id);
  }

  function saveWalkthroughResults(results) {
    writeStorage(STORAGE_KEYS.walkthroughResults, results);
  }

  function getWalkthroughSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.walkthroughSession);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.active) {
        return null;
      }
      return {
        active: true,
        startedAt: String(parsed.startedAt || new Date().toISOString()),
        startTimeMs: Number(parsed.startTimeMs) || Date.now(),
        expectedStep: clampNumber(Number(parsed.expectedStep) || 1, 1, 5),
        completedSteps: Array.isArray(parsed.completedSteps) ? parsed.completedSteps.filter(Number.isInteger) : [],
        errors: Math.max(0, Number(parsed.errors) || 0),
        complaintId: String(parsed.complaintId || ""),
        complaintCategory: String(parsed.complaintCategory || ""),
        rating: clampNumber(Number(parsed.rating) || 4, 1, 5)
      };
    } catch (error) {
      return null;
    }
  }

  function saveWalkthroughSession(session) {
    writeStorage(STORAGE_KEYS.walkthroughSession, session);
  }

  function clearWalkthroughSession() {
    localStorage.removeItem(STORAGE_KEYS.walkthroughSession);
  }

  function getUsers() {
    return readStorageArray(STORAGE_KEYS.users)
      .map((entry) => ({
        id: String(entry.id || generateUserId()),
        name: String(entry.name || "").trim(),
        email: normalizeEmail(String(entry.email || "")),
        phone: String(entry.phone || ""),
        department: String(entry.department || ""),
        role: String(entry.role || "Student"),
        collegeId: String(entry.collegeId || "").toUpperCase(),
        passwordToken: String(entry.passwordToken || encodePassword("College@123")),
        createdAt: entry.createdAt || new Date().toISOString(),
        updatedAt: entry.updatedAt || entry.createdAt || new Date().toISOString()
      }))
      .filter((entry) => entry.name && entry.email && entry.passwordToken);
  }

  function saveUsers(users) {
    writeStorage(STORAGE_KEYS.users, users);
  }

  function findUserByEmail(email) {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) {
      return null;
    }
    return getUsers().find((user) => user.email === normalizedEmail) || null;
  }

  function findUserById(userId) {
    const normalized = String(userId || "").trim();
    if (!normalized) {
      return null;
    }
    return getUsers().find((user) => user.id === normalized) || null;
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.currentUser) || localStorage.getItem(STORAGE_KEYS.legacyUser);
      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return null;
      }

      const expiresAt = Number(parsed.expiresAt);
      if (Number.isFinite(expiresAt) && expiresAt > 0 && Date.now() > expiresAt) {
        localStorage.removeItem(STORAGE_KEYS.currentUser);
        localStorage.removeItem(STORAGE_KEYS.legacyUser);
        return null;
      }

      const matched = parsed.userId ? findUserById(parsed.userId) : findUserByEmail(parsed.email || "");

      const name = String((matched && matched.name) || parsed.name || "").trim();
      const email = normalizeEmail(String((matched && matched.email) || parsed.email || ""));

      if (!name || !email) {
        return null;
      }

      return {
        userId: String((matched && matched.id) || parsed.userId || ""),
        name,
        email,
        role: String((matched && matched.role) || parsed.role || "Student"),
        department: String((matched && matched.department) || parsed.department || ""),
        collegeId: String((matched && matched.collegeId) || parsed.collegeId || ""),
        phone: String((matched && matched.phone) || parsed.phone || ""),
        loggedInAt: parsed.loggedInAt || new Date().toISOString(),
        expiresAt: Number.isFinite(expiresAt) ? expiresAt : 0
      };
    } catch (error) {
      return null;
    }
  }

  function createSessionUser(user, rememberMe) {
    const ttlMs = (rememberMe ? REMEMBER_DAYS * 24 : SESSION_HOURS) * 60 * 60 * 1000;
    return {
      userId: user.id,
      name: user.name,
      email: normalizeEmail(user.email),
      role: user.role,
      department: user.department,
      collegeId: user.collegeId,
      phone: user.phone,
      loggedInAt: new Date().toISOString(),
      expiresAt: Date.now() + ttlMs,
      rememberMe: Boolean(rememberMe)
    };
  }

  function setCurrentUser(user) {
    writeStorage(STORAGE_KEYS.currentUser, {
      userId: user.userId || "",
      name: user.name,
      email: normalizeEmail(user.email),
      role: user.role || "Student",
      department: user.department || "",
      collegeId: user.collegeId || "",
      phone: user.phone || "",
      loggedInAt: user.loggedInAt || new Date().toISOString(),
      expiresAt: Number(user.expiresAt) || 0,
      rememberMe: Boolean(user.rememberMe)
    });
    localStorage.removeItem(STORAGE_KEYS.legacyUser);
  }

  function hydrateUserName(user) {
    const elements = document.querySelectorAll(".js-user-name");
    const name = user.name.split(" ")[0] || user.name;
    elements.forEach((el) => {
      el.textContent = name;
      el.setAttribute("title", `${user.name} (${user.role || "User"})`);
    });
  }

  function getActivityLog() {
    return readStorageArray(STORAGE_KEYS.activityLog)
      .map((entry) => ({
        type: String(entry.type || "activity"),
        complaintId: String(entry.complaintId || ""),
        message: String(entry.message || "Activity update"),
        at: String(entry.at || new Date().toISOString())
      }))
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }

  function addActivityLog(entry) {
    const logs = getActivityLog();
    logs.unshift({
      type: String(entry.type || "activity"),
      complaintId: String(entry.complaintId || ""),
      message: String(entry.message || "Activity update"),
      at: entry.at || new Date().toISOString()
    });
    writeStorage(STORAGE_KEYS.activityLog, logs.slice(0, 80));
  }

  function migrateLegacyData() {
    const normalizedUsers = getUsers();
    saveUsers(normalizedUsers);

    const normalizedComplaints = getComplaints();
    saveComplaints(normalizedComplaints);
  }

  function exportComplaintsAsJson() {
    const complaints = getComplaints();
    if (complaints.length === 0) {
      showToast("No complaints available to export.", "warning");
      return;
    }

    const payload = JSON.stringify(complaints, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    link.href = url;
    link.download = "complaints-export-" + stamp + ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
    showToast("Complaints exported successfully.", "success");
  }

  function updatePasswordStrengthUI(password) {
    const messageEl = document.getElementById("passwordStrengthText");
    if (!messageEl) {
      return;
    }

    if (!password) {
      messageEl.textContent = "Use upper, lower, number, and symbol for a stronger password.";
      return;
    }

    const score = passwordStrengthScore(password);
    if (score <= 1) {
      messageEl.textContent = "Password strength: Weak";
    } else if (score <= 3) {
      messageEl.textContent = "Password strength: Moderate";
    } else {
      messageEl.textContent = "Password strength: Strong";
    }
  }

  function passwordStrengthScore(password) {
    let score = 0;

    if (password.length >= 8) {
      score += 1;
    }
    if (/[a-z]/.test(password)) {
      score += 1;
    }
    if (/[A-Z]/.test(password)) {
      score += 1;
    }
    if (/\d/.test(password)) {
      score += 1;
    }
    if (/[^A-Za-z0-9]/.test(password)) {
      score += 1;
    }

    return score;
  }

  function isStrongPassword(password) {
    return passwordStrengthScore(password) >= 5;
  }

  function isPasswordMatch(password, token) {
    return encodePassword(password) === String(token || "");
  }

  function encodePassword(value) {
    const input = String(value || "");
    const reversed = input.split("").reverse().join("");

    try {
      return btoa(encodeURIComponent(reversed));
    } catch (error) {
      return reversed;
    }
  }

  function readStorageArray(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function showToast(message, type) {
    const container = document.getElementById("toastContainer");
    if (!container) {
      return;
    }

    const safeType = ["info", "success", "warning"].includes(type) ? type : "info";

    const toast = document.createElement("div");
    toast.className = "toast toast-" + safeType;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function updateTimerText(milliseconds) {
    const timerEl = document.getElementById("walkthroughTimer");
    if (!timerEl) {
      return;
    }
    timerEl.textContent = formatDuration(milliseconds);
  }

  function formatDate(isoDateString) {
    const date = new Date(isoDateString);
    if (Number.isNaN(date.getTime())) {
      return "-";
    }
    return date.toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatDateOnly(isoDateString) {
    const date = new Date(isoDateString);
    if (Number.isNaN(date.getTime())) {
      return "-";
    }
    return date.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "2-digit"
    });
  }

  function formatDuration(milliseconds) {
    const safeMs = Math.max(0, Math.floor(Number(milliseconds) || 0));
    const totalSeconds = Math.floor(safeMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  }

  function clampNumber(value, min, max) {
    if (!Number.isFinite(value)) {
      return min;
    }
    return Math.min(max, Math.max(min, value));
  }

  function average(values) {
    if (!Array.isArray(values) || values.length === 0) {
      return 0;
    }
    const sum = values.reduce((acc, value) => acc + value, 0);
    return sum / values.length;
  }

  function appendUnique(list, value) {
    const source = Array.isArray(list) ? list.slice() : [];
    if (!source.includes(value)) {
      source.push(value);
    }
    return source;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function isLikelyCollegeEmail(value) {
    const email = normalizeEmail(value);
    return /@(.*\.)?(edu|ac\.in|college)\b/.test(email) || email.includes("@") && email.includes(".");
  }

  function isValidPhone(value) {
    return /^\d{10}$/.test(String(value || "").trim());
  }

  function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
  }

  function isValidUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (error) {
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }
})();
