'use client';

import * as React from 'react';
import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { maskRupiah, parseRupiah } from '@/lib/format';

interface MoneyInputProps extends React.ComponentProps<typeof Input> {
  value?: string;
  onValueChange?: (rupiah: number) => void;
}

export function MoneyInput({
  className,
  value = '',
  onValueChange,
  ...props
}: MoneyInputProps) {
  const [text, setText] = useState(() => maskRupiah(value));

  useEffect(() => {
    setText(maskRupiah(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = maskRupiah(e.target.value);
    setText(masked);
    onValueChange?.(parseRupiah(masked));
  };

  return (
    <Input
      {...props}
      className={className}
      inputMode="numeric"
      placeholder="0"
      value={text}
      onChange={handleChange}
    />
  );
}
