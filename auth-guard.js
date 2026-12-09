
/* Student OS｜Supabase 登入保護 */

(() => {
  "use strict";

  // 請填入你在 login.html 使用的相同設定
  const SUPABASE_URL = "local-demo";
  const SUPABASE_KEY = "local-demo";

  const LOGIN_PAGE = "login.html";

  // 先隱藏頁面，避免驗證期間顯示內容
  document.documentElement.style.visibility = "hidden";

  function goToLogin() {
    window.location.replace(LOGIN_PAGE);
  }

  function showPage() {
    document.documentElement.style.visibility = "visible";
  }

  async function initializeAuth() {
    try {
      if (!window.supabase?.createClient) {
        throw new Error("Supabase SDK 載入失敗");
      }

      const client = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
      );

      // 取得並驗證目前使用者
      const { data, error } = await client.auth.getUser();

      if (error || !data?.user) {
        goToLogin();
        return;
      }

      // 會員停用由資料庫限制；此處另外阻止頁面進入。
      if (data.user.id === "demo-admin" && !location.pathname.endsWith("/admin.html")) { location.replace("admin.html"); return; }
      const active = await client.schema('student_os').rpc('member_active');
      if (active.error) throw active.error;
      if (!active.data) { alert('此帳號已停用 Student OS，請聯絡管理員。'); await client.auth.signOut(); goToLogin(); return; }
      document.documentElement.dataset.osTimer = data.user.user_metadata?.os_study_timer === false ? "off" : "on";
      if (document.documentElement.dataset.osTimer === "off" && location.pathname.endsWith("/study.html")) { location.replace("index.html"); return; }
      // 提供其他頁面程式使用
      window.studentOSAuth = {
        client,
        user: data.user,

        async logout() {
          const { error } = await client.auth.signOut();

          if (error) {
            alert("登出失敗：" + error.message);
            return;
          }

          goToLogin();
        }
      };

      // 在頁面右上角新增登出按鈕
      const logoutButton = document.createElement("button");
      logoutButton.type = "button";
      logoutButton.dataset.osI18n="登出";logoutButton.dataset.osPrefix="🚪 ";logoutButton.textContent="🚪 "+window.osTranslate("登出");
      logoutButton.id = "studentOSLogout";

      Object.assign(logoutButton.style, {
        position: "fixed",
        top: "16px",
        right: "20px",
        zIndex: "9999",
        padding: "10px 18px",
        background: "#7659aa",
        color: "#fff",
        border: "none",
        borderRadius: "12px",
        cursor: "pointer",
        fontSize: "14px"
      });

      logoutButton.addEventListener("click", () => {
        window.studentOSAuth.logout();
      });

      document.body.appendChild(logoutButton);

      // 監聽登入狀態改變
      client.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          goToLogin();
        }
      });

      const banner=document.createElement('div');banner.style.cssText='position:fixed;bottom:12px;right:12px;z-index:9998;background:var(--os-surface,#fff);color:var(--os-text,#333);border:1px solid var(--os-border,#aaa);border-radius:12px;padding:8px;font-size:12px;box-shadow:0 2px 8px #0002';const demoLabel=document.createElement('span');demoLabel.textContent=window.osTranslate('評分展示版')+'｜'+window.osTranslate('全為虛構資料')+' ';banner.append(demoLabel);const reset=document.createElement('button');reset.dataset.osI18n='重置展示資料';reset.textContent=window.osTranslate('重置展示資料');reset.onclick=window.demoReset;banner.append(reset);document.body.append(banner);showPage();

    } catch (error) {
      console.error("Student OS 身分驗證失敗：", error);
      goToLogin();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeAuth,
      { once: true }
    );
  } else {
    initializeAuth();
  }
})();
