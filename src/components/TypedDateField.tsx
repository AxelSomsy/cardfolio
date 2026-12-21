"use client";

import { useEffect, useId, useRef, useState } from "react";
import { dateInputText, parseTypedDate } from "@/lib/card-date";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const dateError = "Enter a valid date (DD/MM/YYYY).";

export default function TypedDateField({ label, value, onChange, disabled }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [touched, setTouched] = useState(false);
  const parsed = parseTypedDate(value);
  const invalid = parsed === null;
  const showError = invalid && (touched || value.trim().length >= 8);

  useEffect(() => {
    inputRef.current?.setCustomValidity(invalid ? dateError : "");
    if (value === "") setTouched(false);
  }, [invalid, value]);

  return <div className="typed-date-field">
    <label htmlFor={id}>{label}</label>
    <div className="typed-date-controls">
      <input id={id} ref={inputRef} type="text" inputMode="numeric" placeholder="DD/MM/YYYY"
        value={value} disabled={disabled} autoComplete="off" aria-invalid={invalid || undefined}
        aria-describedby={showError ? id + "-error" : undefined}
        onChange={event => {
          const raw = event.target.value;
          event.currentTarget.setCustomValidity(parseTypedDate(raw) === null ? dateError : "");
          onChange(raw);
        }}
        onBlur={() => {
          setTouched(true);
          if (parsed !== null) {
            const formatted = dateInputText(parsed);
            if (formatted !== value) onChange(formatted);
          }
        }}
        onInvalid={() => setTouched(true)}/>
      <div className="typed-date-picker" title="Choose a date from the calendar">
        <span className="date-calendar-icon" aria-hidden="true"/>
        <input type="date" aria-label={label + " — calendar"} value={parsed || ""} disabled={disabled}
          onClick={event => {
            try {
              if (typeof event.currentTarget.showPicker === "function") {
                event.currentTarget.showPicker();
                event.preventDefault();
              }
            } catch { /* Leave the native date control available as a fallback. */ }
          }}
          onChange={event => { onChange(dateInputText(event.target.value)); setTouched(false); }}/>
      </div>
    </div>
    {showError && <span id={id + "-error"} className="typed-date-error" role="status">{dateError}</span>}
  </div>;
}
