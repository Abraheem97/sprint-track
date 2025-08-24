import React, { Fragment } from 'react';
import { Listbox, Transition } from '@headlessui/react';
import clsx from 'classnames';

export default function Select({ value, onChange, options, label, className }) {
  const selected = options.find(o => o.value === value) || options[0];
  return (
    <div className={clsx("text-sm", className)}>
      {label && <div className="text-xs text-gray-500 mb-1">{label}</div>}
      <Listbox value={value} onChange={onChange}>
        <div className="relative">
          <Listbox.Button className="relative w-full cursor-default rounded-md border bg-white py-2 pl-3 pr-10 text-left shadow-sm focus:outline-none">
            <span className="block truncate">
              {selected?.chip ? <Chip {...selected.chip} /> : selected?.label}
            </span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
              <svg className="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor"><path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.25 8.29a.75.75 0 01-.02-1.08z"/></svg>
            </span>
          </Listbox.Button>
          <Transition as={Fragment} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
            <Listbox.Options className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-white py-1 shadow-lg focus:outline-none">
              {options.map((opt) => (
                <Listbox.Option
                  key={opt.value}
                  className={({ active }) =>
                    clsx("relative cursor-pointer select-none py-2 pl-3 pr-9 text-sm",
                      active ? "bg-indigo-50 text-indigo-700" : "text-gray-900")}
                  value={opt.value}
                >
                  {({ selected }) => (
                    <>
                      <span className={clsx("block truncate", selected ? "font-medium" : "font-normal")}>
                        {opt.chip ? <Chip {...opt.chip} /> : opt.label}
                      </span>
                      {selected && (
                        <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-indigo-600">
                          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.42l-7.5 7.5a1 1 0 01-1.42 0l-3-3a1 1 0 111.42-1.42l2.29 2.29 6.79-6.79a1 1 0 011.42 0z" clipRule="evenodd"/></svg>
                        </span>
                      )}
                    </>
                  )}
                </Listbox.Option>
              ))}
            </Listbox.Options>
          </Transition>
        </div>
      </Listbox>
    </div>
  );
}

function Chip({ text, tone="muted" }) {
  const base = "inline-flex items-center rounded-md px-2 py-0.5 text-[11px]";
  const toneCls = tone === "accent"
    ? "bg-indigo-100 text-indigo-700"
    : tone === "warn"
      ? "bg-amber-100 text-amber-800"
      : tone === "danger"
        ? "bg-rose-100 text-rose-700"
        : "bg-gray-100 text-gray-700";
  return <span className={clsx(base, toneCls)}>{text}</span>;
}
