/**
 * The username field. It is a plain GET form, so it works before any script
 * has loaded: `/u?login=…` reads the name and forwards to that scroll's page.
 */
export function SummonForm({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <form className="summon" action="/u" method="get">
      <label className="cartouche">
        <span className="visually-hidden">GitHub username</span>
        <span aria-hidden="true">github.com/</span>
        <input
          name="login"
          type="text"
          required
          maxLength={80}
          defaultValue={defaultValue}
          placeholder="username"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
      </label>
      <button className="button" type="submit">
        Unroll the scroll
      </button>
    </form>
  );
}
