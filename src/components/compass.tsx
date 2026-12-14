import { useMegnetoMeter } from "@/hooks/use-magnetometer";
import { useEffect, useRef } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const CARDINALS: Record<number, string> = { 0: "N", 90: "E", 180: "S", 270: "W" };
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const ACCENT = "#22d3ee";
const NORTH = "#f43f5e";

export function Compass() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { available, x, y, z, heading } = useMegnetoMeter();
  const size = Math.min(width - 64, 320);

  // Dial turns by -heading; take the shortest path so 359° -> 1° doesn't spin all the way round.
  const rotation = useSharedValue(0);
  const target = useRef(0);
  useEffect(() => {
    const diff = -heading - target.current;
    target.current += ((((diff % 360) + 540) % 360) - 180);
    rotation.value = withTiming(target.current, {
      duration: 150,
      easing: Easing.out(Easing.quad),
    });
  }, [heading, rotation]);

  const dialStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const rounded = Math.round(heading) % 360;
  const needle = size * 0.3;

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 },
      ]}
    >
      <Text style={styles.title}>Compass</Text>
      <Text style={styles.subtitle}>Hold the phone flat and turn slowly.</Text>

      <View style={styles.readout}>
        <Text style={styles.heading}>{rounded}°</Text>
        <Text style={styles.direction}>
          {DIRECTIONS[Math.round(heading / 45) % 8]}
        </Text>
      </View>

      {available === false && (
        <Text style={styles.warning}>Magnetometer not available.</Text>
      )}

      <View style={styles.stage}>
        <View style={styles.lubber} />
        <View
          style={[
            styles.bezel,
            { width: size + 28, height: size + 28, borderRadius: size },
          ]}
        >
          <Animated.View
            style={[
              styles.dial,
              { width: size, height: size, borderRadius: size / 2 },
              dialStyle,
            ]}
          >
            <View
              style={[
                styles.innerRing,
                { margin: size * 0.24, borderRadius: size / 2 },
              ]}
            />

            {TICKS.map((deg) => (
              <View
                key={deg}
                style={[
                  StyleSheet.absoluteFill,
                  styles.tickArm,
                  { transform: [{ rotate: `${deg}deg` }] },
                ]}
              >
                <View
                  style={[
                    deg % 30 === 0
                      ? styles.tickMajor
                      : deg % 10 === 0
                        ? styles.tickMid
                        : styles.tickMinor,
                    deg === 0 && { backgroundColor: NORTH },
                  ]}
                />
                {deg % 30 === 0 && (
                  <Text
                    style={[
                      styles.label,
                      CARDINALS[deg] !== undefined && styles.cardinal,
                      deg === 0 && { color: NORTH },
                    ]}
                  >
                    {CARDINALS[deg] ?? deg}
                  </Text>
                )}
              </View>
            ))}

            <View style={[StyleSheet.absoluteFill, styles.center]}>
              <View
                style={[
                  styles.triangle,
                  { borderBottomWidth: needle, borderBottomColor: NORTH },
                ]}
              />
              <View
                style={[
                  styles.triangle,
                  { borderTopWidth: needle, borderTopColor: "#cbd5e1" },
                ]}
              />
            </View>
          </Animated.View>

          <View style={styles.hub}>
            <View style={styles.hubDot} />
          </View>
        </View>
      </View>

      <View style={styles.sensorRow}>
        {(
          [
            ["X", x],
            ["Y", y],
            ["Z", z],
          ] as const
        ).map(([axis, value]) => (
          <View key={axis} style={styles.chip}>
            <Text style={styles.chipAxis}>{axis}</Text>
            <Text style={styles.chipValue}>{value.toFixed(1)}</Text>
            <Text style={styles.chipUnit}>μT</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#050b14",
    paddingHorizontal: 20,
  },
  title: {
    color: "#ecfeff",
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  subtitle: {
    color: "#64748b",
    fontSize: 14,
    marginTop: 4,
  },
  readout: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 12,
    marginTop: 24,
  },
  heading: {
    color: "#f8fafc",
    fontSize: 64,
    fontWeight: "200",
    fontVariant: ["tabular-nums"],
  },
  direction: {
    color: ACCENT,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: 2,
  },
  warning: {
    color: "#fbbf24",
    textAlign: "center",
    marginTop: 8,
    fontSize: 13,
  },
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  lubber: {
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderTopWidth: 16,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: ACCENT,
    marginBottom: 8,
  },
  bezel: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0b1726",
    borderWidth: 1,
    borderColor: "#1e3a52",
    boxShadow: "0 0 48px rgba(34, 211, 238, 0.18)",
  },
  dial: {
    backgroundColor: "#07101b",
    borderWidth: 2,
    borderColor: "#123049",
  },
  innerRing: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: "#12304966",
  },
  tickArm: {
    alignItems: "center",
    paddingTop: 6,
  },
  tickMajor: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: "#e2e8f0",
  },
  tickMid: {
    width: 2,
    height: 11,
    backgroundColor: "#64748b",
  },
  tickMinor: {
    width: 1,
    height: 7,
    backgroundColor: "#334155",
  },
  label: {
    marginTop: 4,
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
  cardinal: {
    color: "#f1f5f9",
    fontSize: 20,
    fontWeight: "800",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  triangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  hub: {
    position: "absolute",
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#0f172a",
    borderWidth: 2,
    borderColor: ACCENT,
    alignItems: "center",
    justifyContent: "center",
  },
  hubDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ACCENT,
  },
  sensorRow: {
    flexDirection: "row",
    gap: 10,
  },
  chip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#0b1726",
    borderWidth: 1,
    borderColor: "#1e3a52",
  },
  chipAxis: {
    color: ACCENT,
    fontSize: 12,
    fontWeight: "700",
  },
  chipValue: {
    color: "#e2e8f0",
    fontSize: 18,
    fontVariant: ["tabular-nums"],
    marginTop: 2,
  },
  chipUnit: {
    color: "#475569",
    fontSize: 11,
  },
});
