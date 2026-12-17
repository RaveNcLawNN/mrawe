import { useState } from "react";
import {
  NO_DEV_SETTINGS,
  RESOURCE_NAMES,
  readDevNetworkSettings,
  writeDevNetworkSettings,
  type DevNetworkSettings,
  type ResourceName,
} from "./devNetwork.ts";

// a NEW list with the name added or removed
function toggled(names: readonly ResourceName[], name: ResourceName): ResourceName[] {
  return names.includes(name) ? names.filter((existing) => existing !== name) : [...names, name];
}

// Dev server only (App renders it under import.meta.env.DEV): sets the dev backend's
// ?delay / ?fail / ?empty switches for the following requests.
export function DevNetworkPanel() {
  const [settings, setSettings] = useState(readDevNetworkSettings);

  function update(next: DevNetworkSettings) {
    setSettings(next);
    writeDevNetworkSettings(next);
  }

  // shown in the closed panel, so a switch that is still on is not forgotten
  const active = [
    settings.delayMs > 0 ? `${settings.delayMs} ms` : "",
    settings.fail.length > 0 ? "fail: " + settings.fail.join(", ") : "",
    settings.empty.length > 0 ? "empty: " + settings.empty.join(", ") : "",
  ]
    .filter((part) => part !== "")
    .join(" · ");

  return (
    <details className="dev-panel">
      <summary>Dev backend{active === "" ? "" : ": " + active}</summary>
      <label className="dev-panel-delay">
        Delay (ms)
        <input
          type="number"
          min={0}
          step={500}
          value={settings.delayMs}
          onChange={(event) => update({ ...settings, delayMs: Math.max(0, Number(event.target.value) || 0) })}
        />
      </label>
      <table>
        <thead>
          <tr>
            <th>Resource</th>
            <th>Fail (500)</th>
            <th>Empty ([])</th>
          </tr>
        </thead>
        <tbody>
          {RESOURCE_NAMES.map((name) => (
            <tr key={name}>
              <td>{name}</td>
              <td>
                <input
                  type="checkbox"
                  aria-label={`${name}: answer with HTTP 500`}
                  checked={settings.fail.includes(name)}
                  onChange={() => update({ ...settings, fail: toggled(settings.fail, name) })}
                />
              </td>
              <td>
                {/* case.json is a single object, the backend has no empty answer for it */}
                {name !== "case" && (
                  <input
                    type="checkbox"
                    aria-label={`${name}: answer with an empty list`}
                    checked={settings.empty.includes(name)}
                    onChange={() => update({ ...settings, empty: toggled(settings.empty, name) })}
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint-text">Applies to the next request, also after a reload (F5).</p>
      <button type="button" className="btn btn-secondary btn-small" onClick={() => update(NO_DEV_SETTINGS)}>
        Reset
      </button>
    </details>
  );
}
