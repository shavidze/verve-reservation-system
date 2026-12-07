```tsx
export default function FeatureLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 bg-cream-200 rounded animate-pulse" />
      {/* content skeletons */}
      <div className="space-y-3">
        <div className="h-16 bg-cream-100 rounded-lg animate-pulse" />
        <div className="h-16 bg-cream-100 rounded-lg animate-pulse" />
        <div className="h-16 bg-cream-100 rounded-lg animate-pulse" />
      </div>
    </div>
  );
}
```

## წესები

- გამოიყენე cream-100/cream-200 skeleton ფერებად
- არა Array.from + index key (biome error)
- განმეორებადი ელემენტებისთვის შექმენი helper კომპონენტი ფაილშივე
