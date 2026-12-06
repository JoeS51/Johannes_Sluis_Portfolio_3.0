import type { Metadata } from "next";
import Link from "next/link";
import { InkSpecs, InkTitle, type Spec } from "../ink-specs";
import { links } from "../site";

const description = "Joe Sluis is a software engineer on the Azure HorizonDB engine team, into systems programming and databases.";

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: { canonical: "/about" },
  openGraph: { title: "About", description, url: "/about" },
};

const asciiArt = String.raw`
        -+#%%%#*+-     :+#@@@@%#*@@@@@@@@@@@%=
    -@@#=.      :=*%@@@+:       .   ..::..   -%@@:
  :@%  -*#%%%%%%#*+.  .=#%%%%%%%#=.  :#%%%%%%+: .@@=
 +@. +%%%%%%%%%%%%= .%%%%%%%%%%%%%%%#:  *%%%%%%%+  @@
 @: #%%%%%%%%%%%%- +%%%%%%%%%%%%%%%%%%%- .%%%%%%%%  @%
@@ -%%%%%%%%%%%%* =%%%%%%%%%%%%%%%%%%%%%#  #%%%%%%= @@
@% *%%%%%%%%%%%%  %%%%%%%%%%%%%%%%%%%%%%%%  %%%%%%- @@
@% *%%%%%%%%%%%% =*=::::=%%%%%%%%%%%%#-.    .%%%%%  @*
@@ =%%%%%%%%%%%%   :+::.  %%%%%%%%%%* :..=#  %%%%* *@
=@  %%%%%%%%%%%@ *%%%#::%  %%%%%%%%%  %##%* =%%%%  @%
 @* #%%%%%%%%%%@ +%%%%%%%  %%%%%%%%%+ #%%%= %%%%+ %@
 #@ .%%%%%%%%%%@ *%%%%%%%  %%%%%%%%%%  %%%+ *%%# :@:
  @= #%%%%%%%%%- #%%%%%%%  %%%%%%%%%%#  %%# :%%  @%
  #@  %%%%%%%%%: #%%%%%%% .%%%%%%%%%%%#  %% .%  @@
   @% +%%%%%%%%@  %%%%%%  %%%%%%%%%%%%%%  + +  @@
   :@: #%%%%%%%%+  *%%%. %%%%%%%%%%%%%%%%     @@
    %@  %%%%%%%%%=   .:  :#%%%%%%%%%%%%%%*   @@@@#**@#
     @@  %%%%%%#  %@@@: -: :%%%%%%%%%%%%- -+:::::   @@
      @@  *%%%: ++=-  :%%+  %%%%%%%%%%%%  ::::.  :#@%
       =@%    +@*  ::::.    %%%%%%%%%%%% .@%%@@@@*-
         =@@@@*-@@@%###@@@  %%%%%%%%%%%# #@
                    ..   @  %%%%%%%%%%%+ @@
                         @  %%%%%%%%%%%  @#
                         @  %%%%%%%%%%% .@
                         %@ %%%%%%%%%%= @@
                          @  #%%%%%%%: *@
                           @*  .:.   +@*
                            =@@@@@@@*:`;

const specs: Spec[] = [
  { label: "Name", ja: "名前", value: "Johannes Kazuki Sluis" },
  { label: "Interests", ja: "興味", value: "Systems programming, databases, soccer" },
  { label: "Languages", ja: "言語", value: "Rust, C, Japanese" },
  { label: "Reading", ja: "読書", value: <a href={links.library} target="_blank" rel="noopener noreferrer">Articles I've read and liked</a> },
  { label: "Meet", ja: "面談", value: <a href={links.cal} target="_blank" rel="noopener noreferrer">Book a 15 min call</a> },
  { label: "LinkedIn", ja: "苦手", value: <a href={links.linkedin} target="_blank" rel="noopener noreferrer">joesluis</a> },
];

export default function Page() {
  return (
    <div className="ink-sheet">
      <InkTitle ja="アバウト" title="About" />
      <p className="ink-prose">
        Hey! I&apos;m Joe, a software engineer interested in systems programming.
        I&apos;m on the <a href={links.horizondb} target="_blank" rel="noopener noreferrer">Azure HorizonDB</a> engine team, building a distributed database full time. I also occasionally write articles and make <Link href="/projects">funny projects</Link>.
        Reach out for anything. Cheers!
      </p>
      <InkSpecs specs={specs} />
      {/* <figure className="ink-ascii">
        <pre role="img" aria-label="ASCII art of Slonik, the PostgreSQL elephant">{asciiArt}</pre>
      </figure> */}
    </div>
  );
}
