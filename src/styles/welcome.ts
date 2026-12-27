import { StyleSheet } from "react-native";

export const welcomeColors = {
  cream: "#FAF8F4",
  white: "#FFFFFF",
  primary: "#8E97FD",
  title: "#3F414E",
  subtitle: "#A1A4B2",
};

export const welcomeStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: welcomeColors.white,
  },
  top: {
    flex: 1.1,
    backgroundColor: welcomeColors.cream,
    borderBottomLeftRadius: 80,
    borderBottomRightRadius: 80,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  illustration: {
    width: "100%",
    height: "100%",
  },
  middle: {
    paddingHorizontal: 40,
    alignItems: "center",
    marginTop: 32,
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 26,
    color: welcomeColors.title,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 22,
    color: welcomeColors.subtitle,
    textAlign: "center",
    marginTop: 12,
  },
  bottom: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 24,
    alignItems: "center",
  },
  button: {
    width: "100%",
    height: 63,
    borderRadius: 38,
    backgroundColor: welcomeColors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    letterSpacing: 1,
    color: welcomeColors.white,
  },
  buttonOutline: {
    width: "100%",
    height: 63,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: welcomeColors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  buttonOutlineText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    letterSpacing: 1,
    color: welcomeColors.primary,
  },
  loginRow: {
    flexDirection: "row",
    marginTop: 20,
  },
  loginText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: welcomeColors.subtitle,
  },
  loginLink: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: welcomeColors.primary,
  },
});