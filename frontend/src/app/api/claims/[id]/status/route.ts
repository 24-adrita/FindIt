import { NextRequest, NextResponse } from "next/server";
import {
  generateObjectId,
  getStore,
  isValidObjectId,
  populateClaimForAdmin,
  verifyAuthToken,
} from "@/lib/serverStore";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }
  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { success: false, message: "Forbidden: Administrator privileges required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: "Invalid claim ID format." },
      { status: 400 }
    );
  }

  try {
    const body = (await req.json()) as { status?: string; reviewNotes?: string };
    const targetStatus = (body.status || "").toLowerCase();
    if (targetStatus !== "approved" && targetStatus !== "rejected") {
      return NextResponse.json(
        { success: false, message: "Invalid status. Must be either 'approved' or 'rejected'." },
        { status: 400 }
      );
    }

    const store = getStore();
    const claim = store.claims.find((c) => c._id === id);
    if (!claim) {
      return NextResponse.json(
        { success: false, message: `Claim with ID "${id}" was not found.` },
        { status: 404 }
      );
    }

    if (claim.status !== "pending") {
      return NextResponse.json(
        {
          success: false,
          message: `This claim has already been reviewed with status "${claim.status}".`,
        },
        { status: 400 }
      );
    }

    const item = store.items.find((i) => i._id === claim.itemId);
    if (!item) {
      return NextResponse.json(
        { success: false, message: "The associated item report no longer exists." },
        { status: 404 }
      );
    }

    const now = new Date().toISOString();

    if (targetStatus === "approved") {
      if (item.status === "claimed" || item.status === "resolved") {
        return NextResponse.json(
          {
            success: false,
            message: `Cannot approve claim: Item "${item.title}" is already marked as "${item.status}".`,
          },
          { status: 400 }
        );
      }

      claim.status = "approved";
      claim.reviewedBy = auth.user._id;
      claim.reviewedAt = now;
      claim.updatedAt = now;
      claim.reviewNotes =
        (body.reviewNotes || "").trim() ||
        "Claim approved by verification administrator.";

      item.status = "claimed";
      item.updatedAt = now;

      store.feedbackStats.totalFeedbackCount += 1;
      store.feedbackStats.positiveMatches += 1;
      store.feedbackStats.acceptanceRate = Number(
        (
          (store.feedbackStats.positiveMatches / store.feedbackStats.totalFeedbackCount) *
          100
        ).toFixed(1)
      );

      // Reject competing pending claims for the same item
      for (const other of store.claims) {
        if (other.itemId === item._id && other._id !== claim._id && other.status === "pending") {
          other.status = "rejected";
          other.reviewedBy = auth.user._id;
          other.reviewedAt = now;
          other.updatedAt = now;
          other.reviewNotes = "Item ownership was verified and claimed by another claimant.";

          store.notifications.unshift({
            _id: generateObjectId(),
            userId: other.claimantId,
            type: "claim_rejected",
            title: "Ownership Claim Closed",
            message: `The item "${item.title}" was claimed and verified by another claimant.`,
            relatedItemId: item._id,
            relatedClaimId: other._id,
            matchScore: null,
            isRead: false,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      store.notifications.unshift({
        _id: generateObjectId(),
        userId: claim.claimantId,
        type: "claim_approved",
        title: "Ownership Claim Approved!",
        message: `Your ownership claim for item "${item.title}" was approved. Instructions: ${claim.reviewNotes}`,
        relatedItemId: item._id,
        relatedClaimId: claim._id,
        matchScore: null,
        isRead: false,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      claim.status = "rejected";
      claim.reviewedBy = auth.user._id;
      claim.reviewedAt = now;
      claim.updatedAt = now;
      claim.reviewNotes =
        (body.reviewNotes || "").trim() ||
        "Claim rejected. Evidence did not match verified item attributes.";

      store.feedbackStats.totalFeedbackCount += 1;
      store.feedbackStats.negativeMatches += 1;
      store.feedbackStats.acceptanceRate = Number(
        (
          (store.feedbackStats.positiveMatches / store.feedbackStats.totalFeedbackCount) *
          100
        ).toFixed(1)
      );

      store.notifications.unshift({
        _id: generateObjectId(),
        userId: claim.claimantId,
        type: "claim_rejected",
        title: "Ownership Claim Update",
        message: `Your ownership claim for item "${item.title}" was reviewed and not approved. Note: ${claim.reviewNotes}`,
        relatedItemId: item._id,
        relatedClaimId: claim._id,
        matchScore: null,
        isRead: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Claim successfully ${claim.status}.`,
      data: {
        claim: populateClaimForAdmin(claim),
        itemStatus: item.status,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Internal server error while updating claim status." },
      { status: 500 }
    );
  }
}
