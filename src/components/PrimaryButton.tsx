import { Text, Pressable } from 'react-native'
import { onboardingstyles } from "../styles/onboarding-band";

type PrimaryButtonProps = {
    title: string;
    onPress: () => void;
    disabled?: boolean;
};

const PrimaryButton = ({title, onPress, disabled}: PrimaryButtonProps) => {
  return (
    <Pressable
    onPress={onPress} disabled={disabled} style = {[onboardingstyles.button, disabled && { opacity: 0.5 }]}>
    <Text style = {onboardingstyles.buttonText}>{title}</Text>
    </Pressable>
  )
}

export default PrimaryButton