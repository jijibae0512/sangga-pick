(() => {
  const dialog = document.querySelector("#account");
  const form = dialog.querySelector("form");
  const field = (id) => dialog.querySelector("#member-" + id);
  const name = field("name"),
    phone = field("phone"),
    password = field("password"),
    otp = field("otp");
  const login = document.querySelector("#open-login");
  const register = document.querySelector("#open-registration");
  const submit = form.querySelector(".account-submit");
  const swap = form.querySelector(".account-switch button");
  const reveal = form.querySelector("#reveal-password");
  const status = form.querySelector("#account-status");
  const { url, publishableKey } = window.sanggaSupabase || {};
  const client =
    url && publishableKey && window.supabase
      ? window.supabase.createClient(url, publishableKey, {
          auth: { detectSessionInUrl: false },
        })
      : null;
  const views = {
    signup: [
      "회원가입",
      "연락처를 로그인 아이디로 사용합니다.",
      "회원가입",
      "이미 회원이신가요?",
      "로그인",
    ],
    login: [
      "로그인",
      "가입하신 연락처와 비밀번호를 입력하세요.",
      "로그인",
      "처음이신가요?",
      "회원가입",
    ],
    verify: [
      "연락처 인증",
      "휴대폰으로 발송된 인증번호를 입력하세요.",
      "인증 완료",
      "",
      "다시 입력하기",
    ],
    profile: [
      "회원정보 관리",
      "가입한 연락처를 확인하고 이름을 수정할 수 있습니다.",
      "변경사항 저장",
      "",
      "로그아웃",
    ],
  };
  let mode,
    user,
    pendingPhone,
    busy = false,
    version = 0;
  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle("error", error);
  }
  function setUser(value) {
    user = value;
    login.hidden = !!user;
    register.textContent = user ? "회원정보" : "회원가입";
  }
  const notice = form.querySelector("#account-notice");
  const defaultNotice = notice.textContent;
  let unavailable = false;

  async function checkPhoneProvider(current) {
    let reason = "";
    try {
      const response = await fetch(url + "/auth/v1/settings", {
        headers: { apikey: publishableKey },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error();
      const settings = await response.json();
      if (settings.external?.phone !== true) {
        reason = "현재 휴대폰 가입과 로그인을 이용할 수 없습니다.";
      } else if (mode === "signup" && settings.disable_signup) {
        reason = "현재 신규 회원가입이 중지되어 있습니다.";
      }
    } catch {
      reason = "회원 서비스에 연결할 수 없습니다. 잠시 후 다시 열어 주세요.";
    }
    if (version !== current) return;
    unavailable = Boolean(reason);
    notice.textContent = reason;
    notice.hidden = !reason;
    lock(false);
  }
  function lock(active) {
    busy = active;
    submit.disabled = active || !client || unavailable;
    swap.disabled = active;
    for (const input of [name, phone, password, otp]) {
      input.disabled = active || input.closest("label").hidden;
    }
  }
  function showPassword(visible) {
    password.type = visible ? "text" : "password";
    reveal.textContent = visible ? "숨기기" : "보기";
    reveal.setAttribute("aria-pressed", String(visible));
  }
  function show(next) {
    version++;
    mode = next;
    form.reset();
    showPassword(false);
    message("");
    const [heading, intro, action, prompt, other] = views[mode];
    form.querySelector("h2").textContent = heading;
    form.querySelector("#account-intro").textContent = intro;
    unavailable = !!client && (mode === "signup" || mode === "login");
    notice.hidden = !!client && !unavailable;
    notice.textContent = unavailable
      ? "회원 서비스 연결을 확인하고 있습니다."
      : defaultNotice;
    if (unavailable) checkPhoneProvider(version);
    submit.textContent = action;
    form.querySelector(".account-switch span").textContent = prompt;
    swap.textContent = other;
    name.closest("label").hidden = mode !== "signup" && mode !== "profile";
    phone.closest("label").hidden = mode === "verify";
    phone.readOnly = mode === "profile";
    password.closest("label").hidden = mode === "verify" || mode === "profile";
    password.autocomplete =
      mode === "signup" ? "new-password" : "current-password";
    password.minLength = mode === "signup" ? 8 : 1;
    password.placeholder =
      mode === "signup" ? "8자 이상 입력하세요" : "비밀번호를 입력하세요";
    otp.closest("label").hidden = mode !== "verify";
    lock(false);
    if (!dialog.open) dialog.showModal();
    form.querySelector("input:enabled")?.focus({ preventScroll: true });
  }
  function formatPhone(value) {
    const number = value
      .trim()
      .replace(/[\s()-]/g, "")
      .replace(/^\+?8210/, "010");
    return /^010\d{8}$/.test(number) ? "+82" + number.slice(1) : null;
  }
  const problems = {
    invalid_credentials: "연락처 또는 비밀번호가 올바르지 않습니다.",
    phone_provider_disabled: "현재 휴대폰 가입과 로그인을 이용할 수 없습니다.",
    phone_not_confirmed: "연락처 인증을 먼저 완료하세요.",
    phone_exists: "이미 사용 중인 연락처입니다. 로그인해 주세요.",
    user_already_exists: "이미 가입된 연락처입니다. 로그인해 주세요.",
    weak_password: "더 안전한 비밀번호를 입력해 주세요.",
    otp_expired: "인증번호가 만료되었거나 올바르지 않습니다.",
    over_sms_send_rate_limit: "잠시 후 다시 시도해 주세요.",
    sms_send_failed: "인증 문자를 발송하지 못했습니다.",
  };
  async function request(task) {
    if (!client || busy) return;
    const current = version;
    lock(true);
    message("처리 중입니다…");
    try {
      const { data, error } = await task();
      if (current !== version) return;
      if (error) throw error;
      message("");
      return data;
    } catch (error) {
      if (current === version)
        message(
          problems[error.code] ||
            "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
          true,
        );
    } finally {
      if (current === version) lock(false);
    }
  }
  async function profile(feedback = "") {
    show("profile");
    phone.value = (user.phone || "").replace(
      /^\+?8210(\d{4})(\d{4})$/,
      "010-$1-$2",
    );
    const data = await request(() =>
      client.from("users").select("name").eq("id", user.id).single(),
    );
    if (data) {
      name.value = data.name;
      message(feedback);
    }
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (busy || !client || unavailable) return;
    const fullName = name.value.trim();
    if (!name.disabled && !fullName) {
      message("이름을 입력해 주세요.", true);
      return name.focus();
    }
    if (mode === "profile") {
      const saved = await request(() =>
        client
          .from("users")
          .update({ name: fullName })
          .eq("id", user.id)
          .select("name")
          .single(),
      );
      if (saved) {
        name.value = saved.name;
        message("이름을 변경했습니다.");
      }
      return;
    }
    const number = mode === "verify" ? pendingPhone : formatPhone(phone.value);
    if (!number) {
      message("010으로 시작하는 휴대폰 번호 11자리를 입력하세요.", true);
      return phone.focus();
    }
    const credentials = { phone: number, password: password.value };
    const data = await request(() => {
      if (mode === "verify")
        return client.auth.verifyOtp({
          phone: number,
          token: otp.value,
          type: "sms",
        });
      if (mode === "signup")
        return client.auth.signUp({
          ...credentials,
          options: { data: { name: fullName } },
        });
      return client.auth.signInWithPassword(credentials);
    });
    if (!data) return;
    if (mode === "signup" && !data.session) {
      pendingPhone = number;
      show("verify");
      return;
    }
    if (data.session) {
      setUser(data.session.user);
      await profile(
        mode === "login" ? "로그인했습니다." : "회원가입을 완료했습니다.",
      );
    }
  };
  register.onclick = () => (user ? profile() : show("signup"));
  login.onclick = () => show("login");
  reveal.onclick = () => showPassword(password.type === "password");
  swap.onclick = async () => {
    if (mode !== "profile") return show(mode === "signup" ? "login" : "signup");
    const ok = await request(async () => {
      const { error } = await client.auth.signOut({ scope: "local" });
      return { error, data: true };
    });
    if (ok) {
      setUser(null);
      show("login");
      message("로그아웃했습니다.");
    }
  };
  form.querySelector(".account-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    version++;
    form.reset();
    pendingPhone = null;
    showPassword(false);
  };
  client?.auth.onAuthStateChange((event, session) => {
    setUser(session?.user);
    if (event === "SIGNED_OUT" && mode === "profile" && dialog.open)
      show("login");
  });
})();
