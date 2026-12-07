---
name: check
description: Biome lint + TypeScript type-check ერთად
disable-model-invocation: true
allowed-tools: Bash
---

გაუშვი Biome linting და TypeScript type-checking ერთად.

## ნაბიჯები

1. გაუშვი `npx biome check src/`
2. გაუშვი `npx tsc --noEmit`
3. თუ შეცდომებია - დააჯგუფე კატეგორიებად (lint, format, type errors)
4. მოკლედ აჩვენე შედეგი: რამდენი ფაილი შემოწმდა, რამდენი error/warning

თუ $ARGUMENTS მითითებულია, მხოლოდ ის ფაილები შეამოწმე.
