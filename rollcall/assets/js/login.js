function login() {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const error = document.getElementById("error");

  // ADMIN LOGIN
  if (username === "admin" && password === "admin123") {
    sessionStorage.setItem("rolecall_logged_in", "true");
    sessionStorage.setItem("rolecall_role", "admin");
    window.location.href = "index.html";
    return;
  }

  // EDITOR LOGIN
  if (username === "editor" && password === "editor123") {
    sessionStorage.setItem("rolecall_logged_in", "true");
    sessionStorage.setItem("rolecall_role", "editor");
    window.location.href = "index.html";
    return;
  }

  // INVALID
  error.textContent = "Invalid login details";
}
