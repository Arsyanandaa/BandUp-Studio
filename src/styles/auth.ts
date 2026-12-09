import { StyleSheet } from "react-native";
import { welcomeColors } from "./welcome";

export const authColors = {
  ...welcomeColors,
  inputBg: "#F2F3F7",
  error: "#C0392B",
  success: "#2E8B57",
};

export const authStyles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: authColors.white,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 40,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#EBEAEC",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 20,
    color: authColors.title,
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: authColors.title,
    textAlign: "center",
    marginTop: 32,
    marginBottom: 32,
  },
  input: {
    height: 63,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: authColors.inputBg,
    backgroundColor: authColors.inputBg,
    paddingHorizontal: 20,
    marginBottom: 16,
    fontFamily: "Poppins_400Regular",
    fontSize: 15,
    color: authColors.title,
  },
  inputFocused: {
    borderColor: authColors.primary,
    backgroundColor: authColors.white,
  },
  message: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 12,
  },
  button: {
    width: "100%",
    height: 63,
    borderRadius: 38,
    backgroundColor: authColors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    letterSpacing: 1,
    color: authColors.white,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 24,
  },
  switchText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: authColors.subtitle,
  },
  switchLink: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: authColors.primary,
  },
});