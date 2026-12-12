/**
 * FILE: src/app/index.tsx
 *
 * DESCRIPTION:
 * This is the default entry point of the application (the "/" route).
 *
 * WHY IT EXISTS:
 * Because the root layout (_layout.tsx) performs immediate checks to determine
 * where the user should go (Sign-in, MFA, Customer, or Rider), this screen's
 * only job is to display a loading state. The user will only see this for a
 * fraction of a second before the router redirects them.
 */
import { ActivityIndicator, View } from "react-native";

export default function Index() {
    return (
        <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
            <ActivityIndicator size="large" color="#0A66C2" />
        </View>
    );
}
