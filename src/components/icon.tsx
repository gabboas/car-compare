import { SymbolView, type SymbolViewProps } from 'expo-symbols';

type IconProps = {
  ios: string; // SF Symbols name (iPhone)
  material: string; // Material Symbols name (Android and web)
  size?: number;
  color: string;
};

// One icon that works on every platform: iOS uses Apple's SF Symbols,
// Android and web use Google's Material Symbols.
export function Icon({ ios, material, size = 20, color }: IconProps) {
  const name = { ios, android: material, web: material } as SymbolViewProps['name'];
  return <SymbolView name={name} size={size} tintColor={color} />;
}
