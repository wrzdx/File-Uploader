const getHome = (req, res) => {
  res.redirect("login")
}

const getLogin = (req, res) => {
  res.render("index", {
    title: "File Uploader | Login",
    page: "login",
  })
}

const getSignUp = (req, res) => {
  res.render("index", {
    title: "File Uploader | Sign Up",
    page: "signup",
  })
}

export default { getHome, getLogin, getSignUp }
