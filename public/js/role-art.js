// Only use portraits drawn for the exact role, including when search returns related roles.
const rolePortrait = (() => {
  const files = new Map([
    ['占い師', 'seer'], ['人狼', 'wolf'], ['狩人', 'hunter'],
    ['霊能者', 'medium'], ['狂人', 'madman'], ['妖狐', 'fox'],
  ]);
  return (name, loading = 'lazy') => {
    const file = files.get(name);
    return file ? `<img class="role-portrait" src="art/${file}.webp" width="432" height="592" loading="${loading}" alt="">` : '';
  };
})();
