export default function LeaderboardEmailField({ email }: { email: string }) {
  return (
    <label className="entry-optin">
      <input type="checkbox" name="email" value={email} />
      <span>Email me this room’s leaderboard after each match
        <small>You can always view the leaderboard in the app.</small>
      </span>
    </label>
  );
}
