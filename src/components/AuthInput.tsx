import { useState } from "react";
import { TextInput, TextInputProps } from "react-native";
import { authColors, authStyles } from "../styles/auth";

export default function AuthInput(props: TextInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      placeholderTextColor={authColors.subtitle}
      {...props}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[authStyles.input, focused && authStyles.inputFocused]}
    />
  );
}