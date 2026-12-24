const art = `
                     =++++ ++++=
              ======++**** ****++======
          ===..----+****#   #****+----..===
      =.......----++**###   ###**++----.......=
   ...........----+***###   ###***+----...........
      =.......----++**###   ###**++----.......=
          ===..----+****#   #****+----..===
              ======++**** ****++======
                     =++++ ++++=
`.slice(1, -1);

const codeOf = (run: string) => (/[#*]/.test(run) ? '1;33' : /[+=]/.test(run) ? '38;5;208' : '31');

export const eye = (color: boolean): string =>
  color ? art.replace(/[#*]+|[+=]+|[-.]+/g, (run) => `\x1b[${codeOf(run)}m${run}\x1b[0m`) : art;

export const inColor = (stream: Readonly<{ isTTY?: boolean }>, env: NodeJS.ProcessEnv): boolean =>
  stream.isTTY === true && !env.NO_COLOR && env.TERM !== 'dumb';
